-- Migration: Compliance Assessment Tables
-- Date: 2024-12-01
-- Description: Create tables for comprehensive compliance assessment system

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: compliance_assessments
CREATE TABLE IF NOT EXISTS compliance_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
    assessment_date TIMESTAMP WITH TIME ZONE NOT NULL,
    eu_taxonomy JSONB NOT NULL,
    sfdr_dnsh JSONB NOT NULL,
    governance JSONB NOT NULL,
    esma JSONB NOT NULL,
    overall_compliance DECIMAL(3,2) NOT NULL CHECK (overall_compliance >= 0 AND overall_compliance <= 1),
    risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    recommendations TEXT[] NOT NULL DEFAULT '{}',
    next_assessment TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: audit_outputs
CREATE TABLE IF NOT EXISTS audit_outputs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
    output_format TEXT NOT NULL CHECK (output_format IN ('json', 'pdf', 'xml', 'csv')),
    content JSONB NOT NULL,
    checksum TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: audit_trail
CREATE TABLE IF NOT EXISTS audit_trail (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    user_role TEXT NOT NULL,
    user_ip TEXT NOT NULL,
    user_agent TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    evidence_chain JSONB NOT NULL DEFAULT '[]',
    regulatory_compliance JSONB NOT NULL DEFAULT '[]',
    cryptographic_hash TEXT NOT NULL,
    previous_hash TEXT NOT NULL,
    next_hash TEXT NOT NULL,
    blockchain_transaction_id TEXT,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'failed', 'under_review')),
    metadata JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: audit_trail_reports
CREATE TABLE IF NOT EXISTS audit_trail_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    summary JSONB NOT NULL,
    entries JSONB NOT NULL DEFAULT '[]',
    evidence_chains JSONB NOT NULL DEFAULT '[]',
    regulatory_compliance JSONB NOT NULL DEFAULT '[]',
    verification JSONB NOT NULL,
    recommendations TEXT[] NOT NULL DEFAULT '{}',
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: eu_taxonomy_criteria
CREATE TABLE IF NOT EXISTS eu_taxonomy_criteria (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    criterion_id TEXT UNIQUE NOT NULL,
    activity TEXT NOT NULL,
    nace_code TEXT NOT NULL,
    criterion TEXT NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT[] NOT NULL DEFAULT '{}',
    evidence_types TEXT[] NOT NULL DEFAULT '{}',
    validation_method TEXT NOT NULL,
    threshold DECIMAL(5,4) NOT NULL,
    unit TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('environmental', 'social', 'governance')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: sfdr_dnsh_criteria
CREATE TABLE IF NOT EXISTS sfdr_dnsh_criteria (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    criterion_id TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('environmental', 'social', 'governance')),
    criterion TEXT NOT NULL,
    description TEXT NOT NULL,
    assessment_method TEXT NOT NULL,
    risk_factors TEXT[] NOT NULL DEFAULT '{}',
    mitigation_strategies TEXT[] NOT NULL DEFAULT '{}',
    risk_threshold DECIMAL(3,2) NOT NULL DEFAULT 0.3,
    weight DECIMAL(3,2) NOT NULL DEFAULT 0.33,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: governance_standards
CREATE TABLE IF NOT EXISTS governance_standards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    standard_id TEXT UNIQUE NOT NULL,
    standard TEXT NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT[] NOT NULL DEFAULT '{}',
    evidence_types TEXT[] NOT NULL DEFAULT '{}',
    validation_method TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('board_structure', 'risk_management', 'compliance', 'audit')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: esma_requirements
CREATE TABLE IF NOT EXISTS esma_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requirement_id TEXT UNIQUE NOT NULL,
    regulation TEXT NOT NULL,
    requirement TEXT NOT NULL,
    description TEXT NOT NULL,
    compliance_criteria TEXT[] NOT NULL DEFAULT '{}',
    evidence_types TEXT[] NOT NULL DEFAULT '{}',
    validation_method TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('rts', 'disclosure', 'governance', 'risk_management')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_compliance_assessments_fund_id ON compliance_assessments(fund_id);
CREATE INDEX IF NOT EXISTS idx_compliance_assessments_date ON compliance_assessments(assessment_date);
CREATE INDEX IF NOT EXISTS idx_compliance_assessments_risk_level ON compliance_assessments(risk_level);

CREATE INDEX IF NOT EXISTS idx_audit_outputs_fund_id ON audit_outputs(fund_id);
CREATE INDEX IF NOT EXISTS idx_audit_outputs_format ON audit_outputs(output_format);

CREATE INDEX IF NOT EXISTS idx_audit_trail_resource_id ON audit_trail(resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_timestamp ON audit_trail(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_trail_action ON audit_trail(action);
CREATE INDEX IF NOT EXISTS idx_audit_trail_user_id ON audit_trail(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_verification_status ON audit_trail(verification_status);
CREATE INDEX IF NOT EXISTS idx_audit_trail_cryptographic_hash ON audit_trail(cryptographic_hash);

CREATE INDEX IF NOT EXISTS idx_audit_trail_reports_fund_id ON audit_trail_reports(fund_id);
CREATE INDEX IF NOT EXISTS idx_audit_trail_reports_period ON audit_trail_reports(period_start, period_end);

CREATE INDEX IF NOT EXISTS idx_eu_taxonomy_criteria_category ON eu_taxonomy_criteria(category);
CREATE INDEX IF NOT EXISTS idx_eu_taxonomy_criteria_nace ON eu_taxonomy_criteria(nace_code);

CREATE INDEX IF NOT EXISTS idx_sfdr_dnsh_criteria_category ON sfdr_dnsh_criteria(category);

CREATE INDEX IF NOT EXISTS idx_governance_standards_category ON governance_standards(category);

CREATE INDEX IF NOT EXISTS idx_esma_requirements_category ON esma_requirements(category);
CREATE INDEX IF NOT EXISTS idx_esma_requirements_regulation ON esma_requirements(regulation);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_compliance_assessments_updated_at 
    BEFORE UPDATE ON compliance_assessments 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_audit_outputs_updated_at 
    BEFORE UPDATE ON audit_outputs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_audit_trail_updated_at 
    BEFORE UPDATE ON audit_trail 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_eu_taxonomy_criteria_updated_at 
    BEFORE UPDATE ON eu_taxonomy_criteria 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sfdr_dnsh_criteria_updated_at 
    BEFORE UPDATE ON sfdr_dnsh_criteria 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_governance_standards_updated_at 
    BEFORE UPDATE ON governance_standards 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_esma_requirements_updated_at 
    BEFORE UPDATE ON esma_requirements 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert initial EU Taxonomy criteria
INSERT INTO eu_taxonomy_criteria (criterion_id, activity, nace_code, criterion, description, requirements, evidence_types, validation_method, threshold, unit, category) VALUES
('climate_mitigation', 'Climate change mitigation', '35.11', 'Renewable energy generation', 'Electricity generation from renewable sources', ARRAY['Minimum 50% renewable energy', 'Carbon intensity < 100g CO2/kWh'], ARRAY['energy_mix_data', 'carbon_intensity_calculation'], 'Data validation and calculation verification', 0.5, 'percentage', 'environmental'),
('climate_adaptation', 'Climate change adaptation', '35.12', 'Climate-resilient infrastructure', 'Infrastructure designed to withstand climate impacts', ARRAY['Climate risk assessment', 'Adaptation measures implemented'], ARRAY['risk_assessment_report', 'implementation_evidence'], 'Document review and site inspection', 0.7, 'compliance_score', 'environmental'),
('biodiversity_protection', 'Biodiversity protection', '02.10', 'Sustainable agriculture', 'Agricultural practices that protect biodiversity', ARRAY['Biodiversity impact assessment', 'Habitat protection measures'], ARRAY['impact_assessment', 'protection_evidence'], 'Site inspection and document review', 0.6, 'compliance_score', 'environmental'),
('water_protection', 'Water protection', '36.00', 'Water resource management', 'Sustainable water resource management', ARRAY['Water quality monitoring', 'Conservation measures'], ARRAY['monitoring_data', 'conservation_evidence'], 'Data analysis and site verification', 0.6, 'compliance_score', 'environmental'),
('circular_economy', 'Circular economy', '38.00', 'Waste management', 'Sustainable waste management and recycling', ARRAY['Waste reduction targets', 'Recycling rates'], ARRAY['waste_data', 'recycling_evidence'], 'Data validation and site inspection', 0.5, 'percentage', 'environmental');

-- Insert initial SFDR DNSH criteria
INSERT INTO sfdr_dnsh_criteria (criterion_id, category, criterion, description, assessment_method, risk_factors, mitigation_strategies, risk_threshold, weight) VALUES
('env_climate_change', 'environmental', 'Climate Change Risk', 'Risks related to climate change impacts', 'Climate scenario analysis', ARRAY['Extreme weather events', 'Temperature changes', 'Sea level rise'], ARRAY['Climate adaptation measures', 'Resilience planning'], 0.3, 0.4),
('env_biodiversity', 'environmental', 'Biodiversity Risk', 'Risks related to biodiversity loss', 'Biodiversity impact assessment', ARRAY['Habitat destruction', 'Species extinction', 'Ecosystem degradation'], ARRAY['Habitat protection', 'Biodiversity monitoring'], 0.3, 0.3),
('env_water', 'environmental', 'Water Risk', 'Risks related to water resources', 'Water risk assessment', ARRAY['Water scarcity', 'Water pollution', 'Flooding'], ARRAY['Water conservation', 'Pollution prevention'], 0.3, 0.2),
('social_labor_rights', 'social', 'Labor Rights Risk', 'Risks related to labor rights violations', 'Labor rights audit', ARRAY['Child labor', 'Forced labor', 'Discrimination'], ARRAY['Labor standards', 'Monitoring systems'], 0.3, 0.3),
('social_human_rights', 'social', 'Human Rights Risk', 'Risks related to human rights violations', 'Human rights impact assessment', ARRAY['Indigenous rights', 'Community displacement', 'Cultural heritage'], ARRAY['Human rights policies', 'Stakeholder engagement'], 0.3, 0.3),
('gov_corruption', 'governance', 'Corruption Risk', 'Risks related to corruption', 'Anti-corruption audit', ARRAY['Bribery', 'Embezzlement', 'Fraud'], ARRAY['Anti-corruption policies', 'Internal controls'], 0.3, 0.3),
('gov_tax_compliance', 'governance', 'Tax Compliance Risk', 'Risks related to tax compliance', 'Tax compliance audit', ARRAY['Aggressive tax planning', 'Offshore structures'], ARRAY['Tax compliance policies', 'Transparency measures'], 0.3, 0.3);

-- Insert initial governance standards
INSERT INTO governance_standards (standard_id, standard, description, requirements, evidence_types, validation_method, category) VALUES
('sfdr_governance', 'SFDR Governance Disclosure', 'Governance disclosure requirements under SFDR', ARRAY['Board structure', 'Risk management', 'Compliance framework'], ARRAY['governance_documents', 'board_minutes', 'compliance_reports'], 'Document review and stakeholder interviews', 'board_structure'),
('esma_governance', 'ESMA Governance Requirements', 'Governance requirements under ESMA regulations', ARRAY['Risk management', 'Internal controls', 'Audit framework'], ARRAY['risk_framework', 'control_documents', 'audit_reports'], 'Framework assessment and testing', 'risk_management'),
('esg_governance', 'ESG Governance Framework', 'ESG governance and oversight requirements', ARRAY['ESG strategy', 'ESG risk management', 'ESG reporting'], ARRAY['esg_strategy', 'risk_assessments', 'esg_reports'], 'Strategy review and implementation assessment', 'compliance'),
('board_effectiveness', 'Board Effectiveness Standards', 'Board effectiveness and oversight standards', ARRAY['Board composition', 'Independence', 'Expertise'], ARRAY['board_documents', 'evaluation_reports', 'training_records'], 'Board assessment and evaluation', 'audit');

-- Insert initial ESMA requirements
INSERT INTO esma_requirements (requirement_id, regulation, requirement, description, compliance_criteria, evidence_types, validation_method, category) VALUES
('sfdr_rts', 'SFDR RTS', 'SFDR Regulatory Technical Standards compliance', 'Compliance with SFDR RTS requirements', ARRAY['Disclosure templates', 'Methodology requirements', 'Reporting standards'], ARRAY['disclosure_documents', 'methodology_documents', 'compliance_reports'], 'Document review and compliance testing', 'rts'),
('taxonomy_rts', 'EU Taxonomy RTS', 'EU Taxonomy RTS compliance', 'Compliance with EU Taxonomy RTS requirements', ARRAY['Technical screening criteria', 'Substantial contribution', 'DNSH assessment'], ARRAY['taxonomy_assessments', 'technical_documents', 'validation_reports'], 'Assessment validation and technical review', 'rts'),
('sfdr_disclosure', 'SFDR', 'SFDR Disclosure Standards', 'SFDR disclosure requirements and standards', ARRAY['Article 6/8/9 disclosures', 'PAI indicators', 'Taxonomy alignment'], ARRAY['disclosure_documents', 'pai_reports', 'taxonomy_reports'], 'Regulatory compliance validation', 'disclosure'),
('esg_disclosure', 'ESG', 'ESG Disclosure Standards', 'ESG disclosure requirements and standards', ARRAY['Environmental metrics', 'Social indicators', 'Governance standards'], ARRAY['esg_reports', 'sustainability_data', 'governance_documents'], 'ESG framework validation', 'disclosure');

-- Create view for comprehensive compliance overview
CREATE OR REPLACE VIEW compliance_overview AS
SELECT 
    f.id as fund_id,
    f.isin,
    f.name as fund_name,
    f.manager,
    f.classification_type,
    f.classification_confidence,
    ca.assessment_date,
    ca.overall_compliance,
    ca.risk_level,
    ca.recommendations,
    ca.next_assessment,
    ca.eu_taxonomy->>'overallAlignment' as taxonomy_alignment,
    ca.sfdr_dnsh->>'overall' as sfdr_dnsh_compliant,
    ca.governance->>'overall' as governance_compliant,
    ca.esma->>'overall' as esma_compliant
FROM funds f
LEFT JOIN compliance_assessments ca ON f.id = ca.fund_id
WHERE ca.assessment_date = (
    SELECT MAX(assessment_date) 
    FROM compliance_assessments ca2 
    WHERE ca2.fund_id = f.id
);

-- Create view for audit trail summary
CREATE OR REPLACE VIEW audit_trail_summary AS
SELECT 
    at.resource_id as fund_id,
    COUNT(*) as total_entries,
    COUNT(CASE WHEN at.verification_status = 'verified' THEN 1 END) as verified_entries,
    COUNT(CASE WHEN at.verification_status = 'failed' THEN 1 END) as failed_entries,
    COUNT(CASE WHEN at.blockchain_transaction_id IS NOT NULL THEN 1 END) as blockchain_verified,
    MAX(at.timestamp) as last_activity,
    MIN(at.timestamp) as first_activity
FROM audit_trail at
WHERE at.resource = 'fund'
GROUP BY at.resource_id;

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON compliance_assessments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_outputs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_trail TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON audit_trail_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON eu_taxonomy_criteria TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON sfdr_dnsh_criteria TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON governance_standards TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON esma_requirements TO authenticated;

GRANT SELECT ON compliance_overview TO authenticated;
GRANT SELECT ON audit_trail_summary TO authenticated;
