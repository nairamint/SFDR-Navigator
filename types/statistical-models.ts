/**
 * Statistical Models Types
 * 
 * Type definitions for advanced statistical scoring models
 * Based on Big 4, RegTech, and Big Tech audit standards
 */

export interface BayesianModel {
  id: string;
  type: 'bayesian_hierarchical' | 'ensemble_boosted' | 'neural_network' | 'regulatory_compliant';
  parameters: {
    priorDistribution?: string;
    hyperparameters?: Record<string, any>;
    mcmcSettings?: {
      chains: number;
      iterations: number;
      warmup: number;
      thinning: number;
    };
    baseLearners?: string[];
    ensembleMethod?: string;
    crossValidation?: {
      folds: number;
      method: string;
    };
    regularization?: {
      l1: number;
      l2: number;
    };
    regulatoryFramework?: string;
    complianceThresholds?: Record<string, number>;
    statisticalSignificance?: {
      alpha: number;
      power: number;
      effectSize: string;
    };
    auditRequirements?: {
      traceability: boolean;
      reproducibility: boolean;
      explainability: boolean;
    };
  };
  validation: {
    convergenceDiagnostics?: string[];
    predictiveChecks?: string[];
    outOfSampleValidation?: boolean;
    temporalValidation?: boolean;
    stressTesting?: boolean;
    regulatoryBenchmarking?: boolean;
    peerComparison?: boolean;
    historicalValidation?: boolean;
  };
}

export interface UncertaintyQuantification {
  modelUncertainty: number;
  dataUncertainty: number;
  parameterUncertainty: number;
  totalUncertainty: number;
  confidenceIntervals: Record<string, { lower: number; upper: number }>;
  predictionIntervals: Record<string, { lower: number; upper: number }>;
  sensitivityAnalysis: Record<string, number>;
}

export interface StatisticalValidation {
  modelFit: number;
  predictiveAccuracy: number;
  stabilityScore: number;
  regulatoryCompliance: number;
  crossValidationResults: {
    meanAccuracy: number;
    standardDeviation: number;
    confidenceInterval: { lower: number; upper: number };
  };
  outOfSampleValidation: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
  };
  temporalValidation: {
    driftDetection: boolean;
    performanceStability: number;
    seasonalEffects: Record<string, number>;
  };
}

export interface BiasDetectionResult {
  overallBiasScore: number;
  biasTypes: BiasType[];
  demographicAnalysis: DemographicBiasAnalysis;
  recommendations: string[];
}

export interface BiasType {
  type: 'STATISTICAL' | 'REPRESENTATIONAL' | 'HISTORICAL' | 'MEASUREMENT' | 'AGGREGATION' | 'EVALUATION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  score: number;
  description: string;
  evidence: string[];
  impact: string;
  affectedGroups: string[];
}

export interface DemographicBiasAnalysis {
  genderBias: BiasAnalysis;
  racialBias: BiasAnalysis;
  ageBias: BiasAnalysis;
  socioeconomicBias: BiasAnalysis;
  geographicBias: BiasAnalysis;
}

export interface BiasAnalysis {
  detected: boolean;
  magnitude: number;
  direction: 'positive' | 'negative' | 'neutral';
  statisticalSignificance: boolean;
  effectSize: number;
  recommendations: string[];
}

export interface FairnessAssessment {
  fairnessScore: number;
  fairnessMetrics: FairnessMetric[];
  demographicParity: number;
  equalizedOdds: number;
  predictiveRateParity: number;
  individualFairness: number;
  counterfactualFairness: number;
}

export interface FairnessMetric {
  id: string;
  name: string;
  description: string;
  calculation: string;
  threshold: number;
  weight: number;
  automated: boolean;
  value: number;
  status: 'PASS' | 'FAIL' | 'WARNING';
}

export interface AccountabilityMeasure {
  id: string;
  type: 'MONITORING' | 'ALERTING' | 'ESCALATION' | 'REVIEW';
  description: string;
  effectiveness: number;
  implementation: string;
  frequency: string;
  stakeholders: string[];
}

export interface RiskAssessment {
  overallRiskScore: number;
  riskCategories: RiskCategory[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  mitigationStrategies: string[];
}

export interface RiskCategory {
  category: 'OPERATIONAL' | 'REGULATORY' | 'TECHNICAL' | 'REPUTATIONAL' | 'FINANCIAL';
  riskScore: number;
  probability: number;
  impact: number;
  description: string;
  mitigation: string[];
}

export interface StatisticalComponent {
  score: number;
  confidenceInterval: {
    lower: number;
    upper: number;
  };
  weight: number;
  significance: number;
  trend: 'improving' | 'stable' | 'declining';
  uncertainty: number;
  biasAssessment: BiasAssessment;
  fairnessMetrics: FairnessMetric[];
}

export interface BiasAssessment {
  detectedBias: boolean;
  biasType: string[];
  biasMagnitude: number;
  correctionApplied: boolean;
  correctedScore: number;
  biasCorrectionMethod: string;
  correctionEffectiveness: number;
}

export interface ModelPerformance {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  auc: number;
  calibrationScore: number;
  stabilityScore: number;
  robustnessScore: number;
}

export interface ModelInterpretability {
  featureImportance: Record<string, number>;
  shapValues: Record<string, number[]>;
  partialDependencePlots: Record<string, number[][]>;
  localExplanations: Record<string, any>;
  globalExplanations: Record<string, any>;
}

export interface RegulatoryCompliance {
  sfdrCompliance: boolean;
  esmaCompliance: boolean;
  gdprCompliance: boolean;
  iso27001Compliance: boolean;
  complianceScore: number;
  complianceChecks: ComplianceCheck[];
  auditTrail: AuditTrail[];
}

export interface ComplianceCheck {
  regulation: string;
  requirement: string;
  status: 'COMPLIANT' | 'NON_COMPLIANT' | 'REQUIRES_REVIEW';
  evidence: string;
  timestamp: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface AuditTrail {
  timestamp: string;
  action: string;
  userId: string;
  details: Record<string, any>;
  outcome: 'SUCCESS' | 'FAILURE' | 'WARNING';
  recommendations: string[];
}

export interface StatisticalReport {
  reportId: string;
  timestamp: string;
  modelVersion: string;
  dataVersion: string;
  performance: ModelPerformance;
  interpretability: ModelInterpretability;
  compliance: RegulatoryCompliance;
  recommendations: string[];
  limitations: string[];
  nextSteps: string[];
}
