/**
 * Model Registry Service
 * 
 * Custom implementation for model governance, registry, and reproducibility
 * Priority: HIGH - Week 9-10 implementation
 * 
 * Provides:
 * - Model versioning and tracking
 * - Model metadata management
 * - Experiment tracking
 * - Model deployment management
 * - Reproducibility and audit trails
 * - REST API integration
 */

export interface ModelVersion {
  id: string;
  name: string;
  version: string;
  description: string;
  tags: string[];
  status: 'development' | 'staging' | 'production' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  metrics: ModelMetrics;
  parameters: ModelParameters;
  artifacts: ModelArtifact[];
  dependencies: ModelDependency[];
}

export interface ModelMetrics {
  accuracy?: number;
  precision?: number;
  recall?: number;
  f1Score?: number;
  auc?: number;
  customMetrics?: Record<string, number>;
}

export interface ModelParameters {
  algorithm: string;
  hyperparameters: Record<string, any>;
  featureColumns: string[];
  targetColumn: string;
  preprocessingSteps: string[];
  validationSplit: number;
  randomSeed: number;
}

export interface ModelArtifact {
  name: string;
  type: 'model_file' | 'config_file' | 'data_file' | 'documentation';
  path: string;
  size: number;
  checksum: string;
  createdAt: string;
}

export interface ModelDependency {
  name: string;
  version: string;
  type: 'library' | 'framework' | 'data';
}

export interface Experiment {
  id: string;
  name: string;
  description: string;
  status: 'running' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  createdBy: string;
  tags: string[];
  metrics: Record<string, number>;
  parameters: Record<string, any>;
  artifacts: string[];
}

export interface RegistryConfig {
  storagePath: string;
  maxVersionsPerModel: number;
  enableVersioning: boolean;
  enableExperiments: boolean;
  enableAuditTrail: boolean;
  apiEndpoint?: string;
  authentication?: {
    enabled: boolean;
    apiKey?: string;
    username?: string;
    password?: string;
  };
}

export class ModelRegistry {
  private config: RegistryConfig;
  private isInitialized: boolean = false;
  private models: Map<string, ModelVersion[]> = new Map();
  private experiments: Map<string, Experiment> = new Map();
  private auditTrail: Array<{
    timestamp: string;
    action: string;
    userId: string;
    details: any;
  }> = [];

  constructor(config?: Partial<RegistryConfig>) {
    this.config = {
      storagePath: './model-registry',
      maxVersionsPerModel: 10,
      enableVersioning: true,
      enableExperiments: true,
      enableAuditTrail: true,
      ...config
    };
  }

  /**
   * Initialize the model registry
   */
  async initialize(): Promise<void> {
    try {
      await this.loadRegistryData();
      this.isInitialized = true;
      console.log('[INFO] Model Registry initialized successfully');
    } catch (error) {
      console.error('[ERROR] Failed to initialize Model Registry:', error);
      throw new Error(`Model Registry initialization failed: ${error.message}`);
    }
  }

  /**
   * Register a new model version
   */
  async registerModel(
    name: string,
    version: string,
    description: string,
    parameters: ModelParameters,
    metrics: ModelMetrics,
    artifacts: ModelArtifact[],
    createdBy: string,
    tags: string[] = []
  ): Promise<ModelVersion> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    try {
      const modelVersion: ModelVersion = {
        id: this.generateId(),
        name,
        version,
        description,
        tags,
        status: 'development',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy,
        metrics,
        parameters,
        artifacts,
        dependencies: this.extractDependencies(parameters)
      };

      // Add to registry
      if (!this.models.has(name)) {
        this.models.set(name, []);
      }
      
      const modelVersions = this.models.get(name)!;
      modelVersions.push(modelVersion);

      // Maintain version limit
      if (modelVersions.length > this.config.maxVersionsPerModel) {
        modelVersions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        modelVersions.splice(this.config.maxVersionsPerModel);
      }

      // Add to audit trail
      this.addAuditEntry('register_model', createdBy, {
        modelName: name,
        version,
        description
      });

      return modelVersion;
    } catch (error) {
      console.error('[ERROR] Failed to register model:', error);
      throw new Error(`Model registration failed: ${error.message}`);
    }
  }

  /**
   * Get model versions by name
   */
  async getModelVersions(name: string): Promise<ModelVersion[]> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    return this.models.get(name) || [];
  }

  /**
   * Get specific model version
   */
  async getModelVersion(name: string, version: string): Promise<ModelVersion | null> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    const versions = await this.getModelVersions(name);
    return versions.find(v => v.version === version) || null;
  }

  /**
   * Update model version status
   */
  async updateModelStatus(
    name: string,
    version: string,
    status: ModelVersion['status'],
    updatedBy: string
  ): Promise<ModelVersion> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    const modelVersion = await this.getModelVersion(name, version);
    if (!modelVersion) {
      throw new Error(`Model version not found: ${name}@${version}`);
    }

    modelVersion.status = status;
    modelVersion.updatedAt = new Date().toISOString();

    // Add to audit trail
    this.addAuditEntry('update_model_status', updatedBy, {
      modelName: name,
      version,
      oldStatus: modelVersion.status,
      newStatus: status
    });

    return modelVersion;
  }

  /**
   * Create a new experiment
   */
  async createExperiment(
    name: string,
    description: string,
    createdBy: string,
    tags: string[] = []
  ): Promise<Experiment> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    if (!this.config.enableExperiments) {
      throw new Error('Experiments are not enabled in the registry configuration.');
    }

    try {
      const experiment: Experiment = {
        id: this.generateId(),
        name,
        description,
        status: 'running',
        createdAt: new Date().toISOString(),
        createdBy,
        tags,
        metrics: {},
        parameters: {},
        artifacts: []
      };

      this.experiments.set(experiment.id, experiment);

      // Add to audit trail
      this.addAuditEntry('create_experiment', createdBy, {
        experimentName: name,
        description
      });

      return experiment;
    } catch (error) {
      console.error('[ERROR] Failed to create experiment:', error);
      throw new Error(`Experiment creation failed: ${error.message}`);
    }
  }

  /**
   * Update experiment metrics
   */
  async updateExperimentMetrics(
    experimentId: string,
    metrics: Record<string, number>,
    updatedBy: string
  ): Promise<Experiment> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    const experiment = this.experiments.get(experimentId);
    if (!experiment) {
      throw new Error(`Experiment not found: ${experimentId}`);
    }

    experiment.metrics = { ...experiment.metrics, ...metrics };
    experiment.updatedAt = new Date().toISOString();

    // Add to audit trail
    this.addAuditEntry('update_experiment_metrics', updatedBy, {
      experimentId,
      metrics
    });

    return experiment;
  }

  /**
   * Complete an experiment
   */
  async completeExperiment(
    experimentId: string,
    finalMetrics: Record<string, number>,
    completedBy: string
  ): Promise<Experiment> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    const experiment = this.experiments.get(experimentId);
    if (!experiment) {
      throw new Error(`Experiment not found: ${experimentId}`);
    }

    experiment.status = 'completed';
    experiment.completedAt = new Date().toISOString();
    experiment.metrics = { ...experiment.metrics, ...finalMetrics };

    // Add to audit trail
    this.addAuditEntry('complete_experiment', completedBy, {
      experimentId,
      finalMetrics
    });

    return experiment;
  }

  /**
   * Get experiment by ID
   */
  async getExperiment(experimentId: string): Promise<Experiment | null> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    return this.experiments.get(experimentId) || null;
  }

  /**
   * List all experiments
   */
  async listExperiments(): Promise<Experiment[]> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    return Array.from(this.experiments.values());
  }

  /**
   * Search models by criteria
   */
  async searchModels(criteria: {
    name?: string;
    status?: ModelVersion['status'];
    tags?: string[];
    createdBy?: string;
    dateRange?: { start: string; end: string };
  }): Promise<ModelVersion[]> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    const results: ModelVersion[] = [];

    for (const [name, versions] of this.models.entries()) {
      for (const version of versions) {
        let matches = true;

        if (criteria.name && !name.toLowerCase().includes(criteria.name.toLowerCase())) {
          matches = false;
        }

        if (criteria.status && version.status !== criteria.status) {
          matches = false;
        }

        if (criteria.tags && criteria.tags.length > 0) {
          const hasMatchingTag = criteria.tags.some(tag => version.tags.includes(tag));
          if (!hasMatchingTag) {
            matches = false;
          }
        }

        if (criteria.createdBy && version.createdBy !== criteria.createdBy) {
          matches = false;
        }

        if (criteria.dateRange) {
          const createdAt = new Date(version.createdAt);
          const startDate = new Date(criteria.dateRange.start);
          const endDate = new Date(criteria.dateRange.end);
          
          if (createdAt < startDate || createdAt > endDate) {
            matches = false;
          }
        }

        if (matches) {
          results.push(version);
        }
      }
    }

    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get audit trail
   */
  async getAuditTrail(
    filters?: {
      action?: string;
      userId?: string;
      dateRange?: { start: string; end: string };
    }
  ): Promise<Array<{
    timestamp: string;
    action: string;
    userId: string;
    details: any;
  }>> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    if (!this.config.enableAuditTrail) {
      return [];
    }

    let filteredTrail = [...this.auditTrail];

    if (filters?.action) {
      filteredTrail = filteredTrail.filter(entry => entry.action === filters.action);
    }

    if (filters?.userId) {
      filteredTrail = filteredTrail.filter(entry => entry.userId === filters.userId);
    }

    if (filters?.dateRange) {
      const startDate = new Date(filters.dateRange.start);
      const endDate = new Date(filters.dateRange.end);
      
      filteredTrail = filteredTrail.filter(entry => {
        const entryDate = new Date(entry.timestamp);
        return entryDate >= startDate && entryDate <= endDate;
      });
    }

    return filteredTrail.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Export registry data
   */
  async exportRegistry(): Promise<{
    models: Map<string, ModelVersion[]>;
    experiments: Map<string, Experiment>;
    auditTrail: Array<{ timestamp: string; action: string; userId: string; details: any }>;
  }> {
    if (!this.isInitialized) {
      throw new Error('Model Registry not initialized. Call initialize() first.');
    }

    return {
      models: new Map(this.models),
      experiments: new Map(this.experiments),
      auditTrail: [...this.auditTrail]
    };
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Extract dependencies from model parameters
   */
  private extractDependencies(parameters: ModelParameters): ModelDependency[] {
    const dependencies: ModelDependency[] = [
      {
        name: 'algorithm',
        version: '1.0.0',
        type: 'framework'
      }
    ];

    // Add algorithm-specific dependencies
    if (parameters.algorithm.includes('bert') || parameters.algorithm.includes('transformer')) {
      dependencies.push({
        name: 'transformers',
        version: '4.21.0',
        type: 'library'
      });
    }

    if (parameters.algorithm.includes('xgboost') || parameters.algorithm.includes('lightgbm')) {
      dependencies.push({
        name: 'xgboost',
        version: '1.6.0',
        type: 'library'
      });
    }

    return dependencies;
  }

  /**
   * Add audit trail entry
   */
  private addAuditEntry(action: string, userId: string, details: any): void {
    if (!this.config.enableAuditTrail) {
      return;
    }

    this.auditTrail.push({
      timestamp: new Date().toISOString(),
      action,
      userId,
      details
    });

    // Keep audit trail size manageable
    if (this.auditTrail.length > 10000) {
      this.auditTrail = this.auditTrail.slice(-5000);
    }
  }

  /**
   * Load registry data from storage
   */
  private async loadRegistryData(): Promise<void> {
    // In a real implementation, this would load from persistent storage
    // For now, we'll start with empty data
    this.models.clear();
    this.experiments.clear();
    this.auditTrail = [];
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<RegistryConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  getConfig(): RegistryConfig {
    return { ...this.config };
  }
}

/**
 * Factory function to create Model Registry instances
 */
export function createModelRegistry(config?: Partial<RegistryConfig>): ModelRegistry {
  return new ModelRegistry(config);
}

/**
 * Utility function to validate model parameters
 */
export function validateModelParameters(parameters: ModelParameters): boolean {
  return !!(
    parameters.algorithm &&
    parameters.featureColumns &&
    parameters.featureColumns.length > 0 &&
    parameters.targetColumn &&
    parameters.validationSplit >= 0 &&
    parameters.validationSplit <= 1
  );
}

/**
 * Utility function to calculate model performance score
 */
export function calculatePerformanceScore(metrics: ModelMetrics): number {
  const scores = [];
  
  if (metrics.accuracy !== undefined) scores.push(metrics.accuracy);
  if (metrics.f1Score !== undefined) scores.push(metrics.f1Score);
  if (metrics.auc !== undefined) scores.push(metrics.auc);
  
  if (scores.length === 0) return 0;
  
  return scores.reduce((sum, score) => sum + score, 0) / scores.length;
}
