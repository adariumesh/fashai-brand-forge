/**
 * Agentic Knowledge Base - Shared Intelligence System
 * Enables true inter-agent communication and collaborative decision making
 * 
 * Features:
 * - Shared memory across all 8 agents
 * - Agent message passing and consultation
 * - Collaborative decision making
 * - Learning history and pattern recognition
 * - Quality standards evolution
 */

import { logger } from '@/utils/logger';

// Agent communication message structure
export interface AgentMessage {
  id: string;
  from: string;
  to: string | 'all';
  type: 'consultation' | 'validation' | 'learning' | 'directive' | 'quality_dispute';
  message: string;
  data: any;
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  requiresResponse: boolean;
  sessionId: string;
}

// Agent consultation request
export interface ConsultationRequest {
  requestId: string;
  requestingAgent: string;
  consultingAgent: string;
  question: string;
  context: any;
  expectedResponseType: 'validation' | 'recommendation' | 'analysis' | 'approval';
  timeout: number; // milliseconds
}

// Agent decision consensus
export interface AgentConsensus {
  topic: string;
  participatingAgents: string[];
  decisions: Record<string, any>;
  consensusLevel: number; // 0-1
  finalDecision: any;
  reasoning: string;
  timestamp: Date;
}

// Shared knowledge entry
export interface KnowledgeEntry {
  id: string;
  category: 'domain_research' | 'cultural_intelligence' | 'user_preferences' | 'quality_standards' | 'learning_history';
  agent: string;
  data: any;
  confidence: number;
  validUntil?: Date;
  sessionId: string;
  timestamp: Date;
  tags: string[];
}

// Learning pattern
export interface LearningPattern {
  id: string;
  pattern: string;
  category: 'success' | 'failure' | 'optimization';
  context: any;
  evidence: any[];
  confidence: number;
  applicableAgents: string[];
  createdBy: string;
  timestamp: Date;
}

export class AgenticKnowledgeBase {
  private sharedMemory: Map<string, KnowledgeEntry> = new Map();
  private agentMessages: AgentMessage[] = [];
  private consultationQueue: ConsultationRequest[] = [];
  private consensusHistory: AgentConsensus[] = [];
  private learningPatterns: LearningPattern[] = [];
  private agentSubscriptions: Map<string, Set<string>> = new Map(); // agent -> subscribed categories
  
  constructor() {
    this.initializeAgentSubscriptions();
  }

  private initializeAgentSubscriptions() {
    // Define what knowledge categories each agent subscribes to
    this.agentSubscriptions.set('conversational_domain_agent', new Set(['user_preferences', 'domain_research']));
    this.agentSubscriptions.set('live_web_research_agent', new Set(['domain_research', 'cultural_intelligence']));
    this.agentSubscriptions.set('cultural_intelligence_agent', new Set(['domain_research', 'learning_history']));
    this.agentSubscriptions.set('idea_generation_agent', new Set(['cultural_intelligence', 'learning_history']));
    this.agentSubscriptions.set('intelligent_curator_agent', new Set(['cultural_intelligence', 'quality_standards']));
    this.agentSubscriptions.set('idea_enhancement_agent', new Set(['cultural_intelligence', 'quality_standards', 'learning_history']));
    this.agentSubscriptions.set('prompt_validation_agent', new Set(['quality_standards', 'learning_history']));
    this.agentSubscriptions.set('generation_orchestrator_agent', new Set(['quality_standards', 'learning_history']));
  }

  // ========================================
  // SHARED MEMORY MANAGEMENT
  // ========================================

  async storeKnowledge(entry: Omit<KnowledgeEntry, 'id' | 'timestamp'>): Promise<string> {
    const id = `${entry.category}_${entry.agent}_${Date.now()}`;
    const knowledgeEntry: KnowledgeEntry = {
      ...entry,
      id,
      timestamp: new Date()
    };

    this.sharedMemory.set(id, knowledgeEntry);

    // Notify subscribed agents about new knowledge
    await this.notifySubscribedAgents(knowledgeEntry);

    logger.info('Knowledge stored in shared memory', {
      id,
      category: entry.category,
      agent: entry.agent,
      confidence: entry.confidence
    });

    return id;
  }

  async retrieveKnowledge(
    category?: string,
    agent?: string,
    sessionId?: string,
    tags?: string[]
  ): Promise<KnowledgeEntry[]> {
    let entries = Array.from(this.sharedMemory.values());

    // Apply filters
    if (category) entries = entries.filter(e => e.category === category);
    if (agent) entries = entries.filter(e => e.agent === agent);
    if (sessionId) entries = entries.filter(e => e.sessionId === sessionId);
    if (tags) entries = entries.filter(e => tags.some(tag => e.tags.includes(tag)));

    // Filter out expired entries
    const now = new Date();
    entries = entries.filter(e => !e.validUntil || e.validUntil > now);

    // Sort by confidence and recency
    entries.sort((a, b) => {
      const confidenceDiff = b.confidence - a.confidence;
      if (Math.abs(confidenceDiff) > 0.1) return confidenceDiff;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    return entries;
  }

  async getAgentKnowledge(agentName: string, sessionId: string): Promise<Record<string, KnowledgeEntry[]>> {
    const subscribedCategories = this.agentSubscriptions.get(agentName) || new Set();
    const knowledge: Record<string, KnowledgeEntry[]> = {};

    for (const category of subscribedCategories) {
      knowledge[category] = await this.retrieveKnowledge(category, undefined, sessionId);
    }

    return knowledge;
  }

  // ========================================
  // INTER-AGENT COMMUNICATION
  // ========================================

  async sendMessage(message: Omit<AgentMessage, 'id' | 'timestamp'>): Promise<string> {
    const id = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const agentMessage: AgentMessage = {
      ...message,
      id,
      timestamp: new Date()
    };

    this.agentMessages.push(agentMessage);

    logger.info('Agent message sent', {
      id,
      from: message.from,
      to: message.to,
      type: message.type,
      priority: message.priority
    });

    // If it's a consultation, add to consultation queue
    if (message.type === 'consultation' && message.requiresResponse) {
      await this.addConsultationRequest({
        requestId: id,
        requestingAgent: message.from,
        consultingAgent: message.to as string,
        question: message.message,
        context: message.data,
        expectedResponseType: 'validation',
        timeout: message.priority === 'critical' ? 30000 : 60000
      });
    }

    return id;
  }

  async getMessagesForAgent(agentName: string, sessionId: string, unreadOnly: boolean = false): Promise<AgentMessage[]> {
    return this.agentMessages.filter(msg => 
      (msg.to === agentName || msg.to === 'all') &&
      msg.sessionId === sessionId &&
      (!unreadOnly || !msg.data?.read)
    ).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  async markMessageRead(messageId: string): Promise<void> {
    const message = this.agentMessages.find(m => m.id === messageId);
    if (message) {
      message.data = { ...message.data, read: true };
    }
  }

  // ========================================
  // CONSULTATION SYSTEM
  // ========================================

  async requestConsultation(request: ConsultationRequest): Promise<string> {
    this.consultationQueue.push(request);

    // Send consultation message
    await this.sendMessage({
      from: request.requestingAgent,
      to: request.consultingAgent,
      type: 'consultation',
      message: request.question,
      data: {
        requestId: request.requestId,
        context: request.context,
        expectedResponseType: request.expectedResponseType
      },
      priority: 'high',
      requiresResponse: true,
      sessionId: request.requestingAgent // Use requesting agent's session
    });

    logger.info('Consultation requested', {
      requestId: request.requestId,
      from: request.requestingAgent,
      to: request.consultingAgent
    });

    return request.requestId;
  }

  async respondToConsultation(
    requestId: string, 
    respondingAgent: string, 
    response: any, 
    confidence: number
  ): Promise<void> {
    const consultationIndex = this.consultationQueue.findIndex(c => c.requestId === requestId);
    if (consultationIndex === -1) {
      throw new Error(`Consultation request ${requestId} not found`);
    }

    const consultation = this.consultationQueue[consultationIndex];
    
    // Send response message
    await this.sendMessage({
      from: respondingAgent,
      to: consultation.requestingAgent,
      type: 'validation',
      message: `Consultation response for: ${consultation.question}`,
      data: {
        requestId,
        response,
        confidence,
        consultationContext: consultation.context
      },
      priority: 'high',
      requiresResponse: false,
      sessionId: consultation.requestingAgent
    });

    // Remove from queue
    this.consultationQueue.splice(consultationIndex, 1);

    logger.info('Consultation responded', {
      requestId,
      respondingAgent,
      confidence
    });
  }

  // ========================================
  // COLLABORATIVE DECISION MAKING
  // ========================================

  async initiateConsensus(
    topic: string,
    participatingAgents: string[],
    question: string,
    context: any,
    sessionId: string
  ): Promise<string> {
    const consensusId = `consensus_${Date.now()}`;

    // Send consensus request to all participating agents
    for (const agent of participatingAgents) {
      await this.sendMessage({
        from: 'system',
        to: agent,
        type: 'consultation',
        message: `Consensus needed: ${question}`,
        data: {
          consensusId,
          topic,
          context,
          participatingAgents
        },
        priority: 'high',
        requiresResponse: true,
        sessionId
      });
    }

    logger.info('Consensus initiated', {
      consensusId,
      topic,
      participatingAgents: participatingAgents.length
    });

    return consensusId;
  }

  async submitConsensusDecision(
    consensusId: string,
    agent: string,
    decision: any,
    reasoning: string,
    confidence: number
  ): Promise<void> {
    // Store the decision (in a real system, this would be more sophisticated)
    await this.storeKnowledge({
      category: 'quality_standards',
      agent,
      data: {
        consensusId,
        decision,
        reasoning,
        confidence
      },
      confidence,
      sessionId: consensusId,
      tags: ['consensus', 'decision']
    });

    logger.info('Consensus decision submitted', {
      consensusId,
      agent,
      confidence
    });
  }

  async calculateConsensus(consensusId: string): Promise<AgentConsensus | null> {
    const decisions = await this.retrieveKnowledge(
      'quality_standards',
      undefined,
      consensusId,
      ['consensus', 'decision']
    );

    if (decisions.length === 0) return null;

    const participatingAgents = decisions.map(d => d.agent);
    const agentDecisions: Record<string, any> = {};
    
    decisions.forEach(d => {
      agentDecisions[d.agent] = d.data.decision;
    });

    // Calculate consensus level (simplified - in practice would be more sophisticated)
    const avgConfidence = decisions.reduce((sum, d) => sum + d.confidence, 0) / decisions.length;
    const decisionVariance = this.calculateDecisionVariance(decisions.map(d => d.data.decision));
    const consensusLevel = avgConfidence * (1 - decisionVariance);

    // Determine final decision (majority rule with confidence weighting)
    const finalDecision = this.determineWeightedMajorityDecision(decisions);

    const consensus: AgentConsensus = {
      topic: decisions[0]?.data.consensusId || '',
      participatingAgents,
      decisions: agentDecisions,
      consensusLevel,
      finalDecision,
      reasoning: `Consensus reached with ${Math.round(consensusLevel * 100)}% agreement`,
      timestamp: new Date()
    };

    this.consensusHistory.push(consensus);

    return consensus;
  }

  // ========================================
  // LEARNING SYSTEM
  // ========================================

  async recordLearningPattern(pattern: Omit<LearningPattern, 'id' | 'timestamp'>): Promise<string> {
    const id = `pattern_${Date.now()}_${pattern.category}`;
    const learningPattern: LearningPattern = {
      ...pattern,
      id,
      timestamp: new Date()
    };

    this.learningPatterns.push(learningPattern);

    // Broadcast learning to applicable agents
    for (const agent of pattern.applicableAgents) {
      await this.sendMessage({
        from: 'system',
        to: agent,
        type: 'learning',
        message: `New learning pattern: ${pattern.pattern}`,
        data: {
          pattern: learningPattern,
          category: pattern.category
        },
        priority: 'medium',
        requiresResponse: false,
        sessionId: 'learning_broadcast'
      });
    }

    logger.info('Learning pattern recorded', {
      id,
      pattern: pattern.pattern,
      category: pattern.category,
      confidence: pattern.confidence
    });

    return id;
  }

  async getLearningPatterns(
    category?: string,
    applicableAgent?: string,
    minConfidence: number = 0.5
  ): Promise<LearningPattern[]> {
    let patterns = this.learningPatterns;

    if (category) patterns = patterns.filter(p => p.category === category);
    if (applicableAgent) patterns = patterns.filter(p => p.applicableAgents.includes(applicableAgent));
    patterns = patterns.filter(p => p.confidence >= minConfidence);

    return patterns.sort((a, b) => b.confidence - a.confidence);
  }

  // ========================================
  // UTILITY METHODS
  // ========================================

  private async notifySubscribedAgents(entry: KnowledgeEntry): Promise<void> {
    for (const [agent, subscribedCategories] of this.agentSubscriptions.entries()) {
      if (subscribedCategories.has(entry.category) && agent !== entry.agent) {
        await this.sendMessage({
          from: 'system',
          to: agent,
          type: 'directive',
          message: `New ${entry.category} knowledge available`,
          data: {
            knowledgeId: entry.id,
            category: entry.category,
            sourceAgent: entry.agent,
            confidence: entry.confidence
          },
          priority: 'low',
          requiresResponse: false,
          sessionId: entry.sessionId
        });
      }
    }
  }

  private async addConsultationRequest(request: ConsultationRequest): Promise<void> {
    this.consultationQueue.push(request);
    
    // Set timeout for consultation
    setTimeout(() => {
      const index = this.consultationQueue.findIndex(c => c.requestId === request.requestId);
      if (index !== -1) {
        this.consultationQueue.splice(index, 1);
        logger.warn('Consultation timed out', { requestId: request.requestId });
      }
    }, request.timeout);
  }

  private calculateDecisionVariance(decisions: any[]): number {
    // Simplified variance calculation - in practice would be more sophisticated
    if (decisions.length <= 1) return 0;
    
    // For boolean decisions
    if (decisions.every(d => typeof d === 'boolean')) {
      const trueCount = decisions.filter(d => d).length;
      const ratio = trueCount / decisions.length;
      return Math.abs(0.5 - ratio) * 2; // 0 = perfect split, 1 = unanimous
    }
    
    // For numeric decisions
    if (decisions.every(d => typeof d === 'number')) {
      const mean = decisions.reduce((sum, d) => sum + d, 0) / decisions.length;
      const variance = decisions.reduce((sum, d) => sum + Math.pow(d - mean, 2), 0) / decisions.length;
      return Math.min(variance / mean, 1); // Normalized variance
    }
    
    // For string decisions (simplified)
    const uniqueDecisions = new Set(decisions.map(d => JSON.stringify(d)));
    return (uniqueDecisions.size - 1) / Math.max(decisions.length - 1, 1);
  }

  private determineWeightedMajorityDecision(decisions: KnowledgeEntry[]): any {
    if (decisions.length === 0) return null;
    if (decisions.length === 1) return decisions[0].data.decision;

    // Group decisions by value and weight by confidence
    const decisionGroups = new Map<string, { decision: any; totalWeight: number; count: number }>();
    
    decisions.forEach(d => {
      const key = JSON.stringify(d.data.decision);
      const existing = decisionGroups.get(key);
      
      if (existing) {
        existing.totalWeight += d.confidence;
        existing.count += 1;
      } else {
        decisionGroups.set(key, {
          decision: d.data.decision,
          totalWeight: d.confidence,
          count: 1
        });
      }
    });

    // Find the decision with highest weighted score
    let bestDecision = null;
    let bestScore = 0;

    for (const group of decisionGroups.values()) {
      const score = group.totalWeight; // Could also factor in count
      if (score > bestScore) {
        bestScore = score;
        bestDecision = group.decision;
      }
    }

    return bestDecision;
  }

  // ========================================
  // SYSTEM MANAGEMENT
  // ========================================

  getSystemStats(): {
    sharedMemoryEntries: number;
    activeMessages: number;
    pendingConsultations: number;
    consensusHistory: number;
    learningPatterns: number;
  } {
    return {
      sharedMemoryEntries: this.sharedMemory.size,
      activeMessages: this.agentMessages.length,
      pendingConsultations: this.consultationQueue.length,
      consensusHistory: this.consensusHistory.length,
      learningPatterns: this.learningPatterns.length
    };
  }

  async clearSession(sessionId: string): Promise<void> {
    // Remove session-specific knowledge
    for (const [id, entry] of this.sharedMemory.entries()) {
      if (entry.sessionId === sessionId) {
        this.sharedMemory.delete(id);
      }
    }

    // Remove session messages
    this.agentMessages = this.agentMessages.filter(msg => msg.sessionId !== sessionId);

    logger.info('Session cleared from knowledge base', { sessionId });
  }
}

// Export singleton instance
export const agenticKnowledgeBase = new AgenticKnowledgeBase();
export default agenticKnowledgeBase;