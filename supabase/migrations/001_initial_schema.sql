-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Create custom types
CREATE TYPE sfdr_article_type AS ENUM ('SFDR_ARTICLE_6', 'SFDR_ARTICLE_8', 'SFDR_ARTICLE_9');
CREATE TYPE document_type AS ENUM ('PROSPECTUS', 'KIID', 'ANNUAL_REPORT', 'SFDR_DISCLOSURE');
CREATE TYPE user_role AS ENUM ('ADMIN', 'USER', 'AUDITOR');
CREATE TYPE execution_status AS ENUM ('RUNNING', 'COMPLETED', 'FAILED');

-- Create tenants table
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    encryption_key TEXT NOT NULL,
    key_rotation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    access_policies JSONB NOT NULL DEFAULT '{}',
    audit_settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    role user_role DEFAULT 'USER',
    permissions JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create funds table
CREATE TABLE funds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    isin TEXT NOT NULL,
    name TEXT NOT NULL,
    manager TEXT NOT NULL,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    classification_type sfdr_article_type NOT NULL,
    classification_confidence DECIMAL(3,2) NOT NULL CHECK (classification_confidence >= 0 AND classification_confidence <= 1),
    classification_evidence JSONB NOT NULL DEFAULT '[]',
    regulatory_compliance JSONB NOT NULL DEFAULT '[]',
    human_attestation JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tenant_id, isin)
);

-- Create PAI indicators table
CREATE TABLE pai_indicators (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
    indicator_id TEXT NOT NULL,
    name TEXT NOT NULL,
    value DECIMAL(15,6) NOT NULL,
    unit TEXT NOT NULL,
    methodology TEXT NOT NULL,
    calculation_provenance JSONB NOT NULL DEFAULT '{}',
    confidence DECIMAL(3,2) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(fund_id, indicator_id)
);

-- Create documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type document_type NOT NULL,
    url TEXT NOT NULL,
    hash TEXT NOT NULL,
    content TEXT,
    processed BOOLEAN DEFAULT FALSE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create embeddings table with pgvector
CREATE TABLE embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(384), -- Using all-MiniLM-L6-v2 embedding size
    metadata JSONB NOT NULL DEFAULT '{}',
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    ip_address INET NOT NULL,
    user_agent TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    hash TEXT NOT NULL,
    signature TEXT NOT NULL
);

-- Create DAG executions table
CREATE TABLE dag_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status execution_status NOT NULL DEFAULT 'RUNNING',
    nodes JSONB NOT NULL DEFAULT '[]',
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    audit_trail JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create LLM responses table
CREATE TABLE llm_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    prompt TEXT NOT NULL,
    response TEXT NOT NULL,
    model TEXT NOT NULL,
    usage JSONB NOT NULL DEFAULT '{}',
    provenance JSONB NOT NULL DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    hash TEXT NOT NULL
);

-- Create MSCI data table
CREATE TABLE msci_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    isin TEXT NOT NULL,
    esg_score DECIMAL(5,2) NOT NULL,
    esg_rating TEXT NOT NULL,
    esg_category TEXT NOT NULL,
    climate_score DECIMAL(5,2),
    climate_rating TEXT,
    governance_score DECIMAL(5,2),
    governance_rating TEXT,
    social_score DECIMAL(5,2),
    social_rating TEXT,
    controversy_score DECIMAL(5,2),
    controversy_rating TEXT,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    UNIQUE(tenant_id, isin)
);

-- Create indexes for performance
CREATE INDEX idx_funds_tenant_id ON funds(tenant_id);
CREATE INDEX idx_funds_isin ON funds(isin);
CREATE INDEX idx_pai_indicators_fund_id ON pai_indicators(fund_id);
CREATE INDEX idx_pai_indicators_tenant_id ON pai_indicators(tenant_id);
CREATE INDEX idx_documents_fund_id ON documents(fund_id);
CREATE INDEX idx_documents_tenant_id ON documents(tenant_id);
CREATE INDEX idx_embeddings_document_id ON embeddings(document_id);
CREATE INDEX idx_embeddings_tenant_id ON embeddings(tenant_id);
CREATE INDEX idx_audit_logs_tenant_id ON audit_logs(tenant_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_dag_executions_tenant_id ON dag_executions(tenant_id);
CREATE INDEX idx_llm_responses_tenant_id ON llm_responses(tenant_id);
CREATE INDEX idx_msci_data_tenant_id ON msci_data(tenant_id);
CREATE INDEX idx_msci_data_isin ON msci_data(isin);

-- Create vector index for embeddings
CREATE INDEX ON embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create function for vector similarity search
CREATE OR REPLACE FUNCTION match_documents(
    query_embedding vector(384),
    match_threshold float,
    match_count int,
    tenant_filter text
)
RETURNS TABLE (
    id uuid,
    content text,
    metadata jsonb,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        embeddings.id,
        embeddings.content,
        embeddings.metadata,
        1 - (embeddings.embedding <=> query_embedding) AS similarity
    FROM embeddings
    WHERE embeddings.tenant_id::text = tenant_filter
    AND 1 - (embeddings.embedding <=> query_embedding) > match_threshold
    ORDER BY embeddings.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Create function to create vector indexes
CREATE OR REPLACE FUNCTION create_vector_indexes()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    -- Drop existing indexes if they exist
    DROP INDEX IF EXISTS embeddings_embedding_idx;
    
    -- Create optimized vector index
    CREATE INDEX embeddings_embedding_idx ON embeddings 
    USING ivfflat (embedding vector_cosine_ops) 
    WITH (lists = 100);
    
    -- Create additional indexes for better performance
    CREATE INDEX IF NOT EXISTS embeddings_tenant_embedding_idx 
    ON embeddings(tenant_id, embedding vector_cosine_ops);
END;
$$;

-- Enable Row Level Security (RLS)
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE pai_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE dag_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE msci_data ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tenant isolation
CREATE POLICY "Users can only access their own tenant data" ON tenants
    FOR ALL USING (id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON users
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON funds
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON pai_indicators
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON documents
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON embeddings
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON audit_logs
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON dag_executions
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON llm_responses
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Users can only access their own tenant data" ON msci_data
    FOR ALL USING (tenant_id = auth.jwt() ->> 'tenant_id');

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_funds_updated_at BEFORE UPDATE ON funds
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pai_indicators_updated_at BEFORE UPDATE ON pai_indicators
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample tenant for development
INSERT INTO tenants (id, name, encryption_key, access_policies, audit_settings)
VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    'Development Tenant',
    'dev-encryption-key-123',
    '{"allowDocumentUpload": true, "allowLLMGeneration": true}',
    '{"logLevel": "DEBUG", "retentionDays": 30, "encryptionEnabled": true}'
);

-- Insert sample user for development
INSERT INTO users (id, email, tenant_id, role, permissions)
VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'admin@sfdr-navigator.com',
    '550e8400-e29b-41d4-a716-446655440000',
    'ADMIN',
    '{"canUploadDocuments": true, "canGenerateReports": true, "canViewAuditLogs": true}'
);
