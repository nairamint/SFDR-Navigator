-- Event Store Schema for SFDR Navigator
-- Based on event-store-db pattern

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create event store tables
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id TEXT NOT NULL,
    stream_version INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    event_data JSONB NOT NULL,
    event_metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(stream_id, stream_version)
);

CREATE TABLE streams (
    stream_id TEXT PRIMARY KEY,
    stream_type TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id TEXT NOT NULL,
    stream_version INTEGER NOT NULL,
    snapshot_data JSONB NOT NULL,
    snapshot_type TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(stream_id, stream_version)
);

-- Create indexes for performance
CREATE INDEX idx_events_stream_id ON events(stream_id);
CREATE INDEX idx_events_event_type ON events(event_type);
CREATE INDEX idx_events_created_at ON events(created_at);
CREATE INDEX idx_snapshots_stream_id ON snapshots(stream_id);

-- Create function to update stream version
CREATE OR REPLACE FUNCTION update_stream_version()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE streams 
    SET version = NEW.stream_version, updated_at = NOW()
    WHERE stream_id = NEW.stream_id;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for stream version updates
CREATE TRIGGER update_stream_version_trigger
    AFTER INSERT ON events
    FOR EACH ROW
    EXECUTE FUNCTION update_stream_version();

-- Insert sample event types for fund classifications
INSERT INTO streams (stream_id, stream_type, version) VALUES
('tenant-550e8400-e29b-41d4-a716-446655440000', 'tenant', 0),
('fund-XX00000001', 'fund', 0),
('fund-XX00000002', 'fund', 0),
('fund-XX00000003', 'fund', 0),
('fund-XX00000004', 'fund', 0),
('fund-XX00000005', 'fund', 0),
('fund-XX00000006', 'fund', 0),
('fund-XX00000007', 'fund', 0),
('fund-XX00000008', 'fund', 0),
('fund-XX00000009', 'fund', 0),
('fund-XX00000010', 'fund', 0),
('fund-XX00000011', 'fund', 0),
('fund-XX00000012', 'fund', 0),
('fund-XX00000013', 'fund', 0),
('fund-XX00000014', 'fund', 0),
('fund-XX00000015', 'fund', 0),
('fund-XX00000016', 'fund', 0),
('fund-XX00000017', 'fund', 0),
('fund-XX00000018', 'fund', 0),
('fund-XX00000019', 'fund', 0),
('fund-XX00000020', 'fund', 0),
('document-001', 'document', 0),
('pai-calculation-001', 'pai_calculation', 0);

-- Sample events for testing fund classifications
INSERT INTO events (stream_id, stream_version, event_type, event_data, event_metadata) VALUES
('tenant-550e8400-e29b-41d4-a716-446655440000', 1, 'TenantCreated', 
 '{"tenant_id": "550e8400-e29b-41d4-a716-446655440000", "name": "Development Tenant", "encryption_key": "dev-key"}',
 '{"user_id": "system", "correlation_id": "test-001"}'),
('fund-XX00000001', 1, 'FundRegistered',
 '{"fund_id": "XX00000001", "name": "BlackRock Asset Management Climate Action Equity Fund", "manager": "BlackRock Asset Management", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-002"}'),
('fund-XX00000002', 1, 'FundRegistered',
 '{"fund_id": "XX00000002", "name": "Vanguard Group Renewable Energy Fixed Income Fund", "manager": "Vanguard Group", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-003"}'),
('fund-XX00000003', 1, 'FundRegistered',
 '{"fund_id": "XX00000003", "name": "State Street Global Advisors Clean Technology Multi-Asset Fund", "manager": "State Street Global Advisors", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-004"}'),
('fund-XX00000004', 1, 'FundRegistered',
 '{"fund_id": "XX00000004", "name": "Fidelity Investments Biodiversity Conservation Alternative Investments Fund", "manager": "Fidelity Investments", "classification_type": "SFDR_ARTICLE_6"}',
 '{"user_id": "system", "correlation_id": "test-005"}'),
('fund-XX00000005', 1, 'FundRegistered',
 '{"fund_id": "XX00000005", "name": "J.P. Morgan Asset Management Circular Economy Real Estate Fund", "manager": "J.P. Morgan Asset Management", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-006"}'),
('fund-XX00000006', 1, 'FundRegistered',
 '{"fund_id": "XX00000006", "name": "Goldman Sachs Asset Management Sustainable Cities Infrastructure Fund", "manager": "Goldman Sachs Asset Management", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-007"}'),
('fund-XX00000007', 1, 'FundRegistered',
 '{"fund_id": "XX00000007", "name": "Morgan Stanley Investment Management Water Management Private Equity Fund", "manager": "Morgan Stanley Investment Management", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-008"}'),
('fund-XX00000008', 1, 'FundRegistered',
 '{"fund_id": "XX00000008", "name": "Allianz Global Investors Air Quality Venture Capital Fund", "manager": "Allianz Global Investors", "classification_type": "SFDR_ARTICLE_6"}',
 '{"user_id": "system", "correlation_id": "test-009"}'),
('fund-XX00000009', 1, 'FundRegistered',
 '{"fund_id": "XX00000009", "name": "Amundi Asset Management Waste Management Green Bonds Fund", "manager": "Amundi Asset Management", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-010"}'),
('fund-XX00000010', 1, 'FundRegistered',
 '{"fund_id": "XX00000010", "name": "PIMCO Sustainable Materials Social Bonds Fund", "manager": "PIMCO", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-011"}'),
('fund-XX00000011', 1, 'FundRegistered',
 '{"fund_id": "XX00000011", "name": "T. Rowe Price Digital Transformation Sustainability Bonds Fund", "manager": "T. Rowe Price", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-012"}'),
('fund-XX00000012', 1, 'FundRegistered',
 '{"fund_id": "XX00000012", "name": "Franklin Templeton Financial Inclusion Corporate Bonds Fund", "manager": "Franklin Templeton", "classification_type": "SFDR_ARTICLE_6"}',
 '{"user_id": "system", "correlation_id": "test-013"}'),
('fund-XX00000013', 1, 'FundRegistered',
 '{"fund_id": "XX00000013", "name": "Invesco Healthcare Access Government Bonds Fund", "manager": "Invesco", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-014"}'),
('fund-XX00000014', 1, 'FundRegistered',
 '{"fund_id": "XX00000014", "name": "Schroders Education Equity High Yield Bonds Fund", "manager": "Schroders", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-015"}'),
('fund-XX00000015', 1, 'FundRegistered',
 '{"fund_id": "XX00000015", "name": "M&G Investment Management Gender Equality Convertible Bonds Fund", "manager": "M&G Investment Management", "classification_type": "SFDR_ARTICLE_6"}',
 '{"user_id": "system", "correlation_id": "test-016"}'),
('fund-XX00000016', 1, 'FundRegistered',
 '{"fund_id": "XX00000016", "name": "Aberdeen Standard Investments Labor Standards Emerging Market Debt Fund", "manager": "Aberdeen Standard Investments", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-017"}'),
('fund-XX00000017', 1, 'FundRegistered',
 '{"fund_id": "XX00000017", "name": "Janus Henderson Investors Human Rights Equity Fund", "manager": "Janus Henderson Investors", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-018"}'),
('fund-XX00000018', 1, 'FundRegistered',
 '{"fund_id": "XX00000018", "name": "Columbia Threadneedle Investments Anti-Corruption Fixed Income Fund", "manager": "Columbia Threadneedle Investments", "classification_type": "SFDR_ARTICLE_6"}',
 '{"user_id": "system", "correlation_id": "test-019"}'),
('fund-XX00000019', 1, 'FundRegistered',
 '{"fund_id": "XX00000019", "name": "Robeco Data Privacy Multi-Asset Fund", "manager": "Robeco", "classification_type": "SFDR_ARTICLE_8"}',
 '{"user_id": "system", "correlation_id": "test-020"}'),
('fund-XX00000020', 1, 'FundRegistered',
 '{"fund_id": "XX00000020", "name": "Impax Asset Management Cybersecurity Alternative Investments Fund", "manager": "Impax Asset Management", "classification_type": "SFDR_ARTICLE_9"}',
 '{"user_id": "system", "correlation_id": "test-021"}');

-- Add classification events for each fund
INSERT INTO events (stream_id, stream_version, event_type, event_data, event_metadata) VALUES
('fund-XX00000001', 2, 'FundClassified',
 '{"fund_id": "XX00000001", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.95, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-001"}'),
('fund-XX00000002', 2, 'FundClassified',
 '{"fund_id": "XX00000002", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.87, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-002"}'),
('fund-XX00000003', 2, 'FundClassified',
 '{"fund_id": "XX00000003", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.92, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-003"}'),
('fund-XX00000004', 2, 'FundClassified',
 '{"fund_id": "XX00000004", "classification_type": "SFDR_ARTICLE_6", "confidence": 0.78, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-004"}'),
('fund-XX00000005', 2, 'FundClassified',
 '{"fund_id": "XX00000005", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.89, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-005"}'),
('fund-XX00000006', 2, 'FundClassified',
 '{"fund_id": "XX00000006", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.84, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-006"}'),
('fund-XX00000007', 2, 'FundClassified',
 '{"fund_id": "XX00000007", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.91, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-007"}'),
('fund-XX00000008', 2, 'FundClassified',
 '{"fund_id": "XX00000008", "classification_type": "SFDR_ARTICLE_6", "confidence": 0.76, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-008"}'),
('fund-XX00000009', 2, 'FundClassified',
 '{"fund_id": "XX00000009", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.93, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-009"}'),
('fund-XX00000010', 2, 'FundClassified',
 '{"fund_id": "XX00000010", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.86, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-010"}'),
('fund-XX00000011', 2, 'FundClassified',
 '{"fund_id": "XX00000011", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.88, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-011"}'),
('fund-XX00000012', 2, 'FundClassified',
 '{"fund_id": "XX00000012", "classification_type": "SFDR_ARTICLE_6", "confidence": 0.79, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-012"}'),
('fund-XX00000013', 2, 'FundClassified',
 '{"fund_id": "XX00000013", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.85, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-013"}'),
('fund-XX00000014', 2, 'FundClassified',
 '{"fund_id": "XX00000014", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.90, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-014"}'),
('fund-XX00000015', 2, 'FundClassified',
 '{"fund_id": "XX00000015", "classification_type": "SFDR_ARTICLE_6", "confidence": 0.77, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-015"}'),
('fund-XX00000016', 2, 'FundClassified',
 '{"fund_id": "XX00000016", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.83, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-016"}'),
('fund-XX00000017', 2, 'FundClassified',
 '{"fund_id": "XX00000017", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.94, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-017"}'),
('fund-XX00000018', 2, 'FundClassified',
 '{"fund_id": "XX00000018", "classification_type": "SFDR_ARTICLE_6", "confidence": 0.75, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-018"}'),
('fund-XX00000019', 2, 'FundClassified',
 '{"fund_id": "XX00000019", "classification_type": "SFDR_ARTICLE_8", "confidence": 0.82, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-019"}'),
('fund-XX00000020', 2, 'FundClassified',
 '{"fund_id": "XX00000020", "classification_type": "SFDR_ARTICLE_9", "confidence": 0.89, "evidence": {"source": "AI Classification", "methodology": "Machine Learning Model v2.1"}}',
 '{"user_id": "ai_system", "correlation_id": "classify-020"}');
