import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'citizen' | 'collector' | 'recycler' | 'admin';

export type SupportedLanguage = 'en' | 'ta' | 'te' | 'hi';

export type WasteCategory = 'recyclable' | 'organic' | 'general' | 'hazardous';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type RequestStatus =
  | 'pending'
  | 'assigned'
  | 'in_transit'
  | 'collected'
  | 'verified'
  | 'cancelled';

export type ReportCategory =
  | 'illegal_dumping'
  | 'overflowing_bin'
  | 'hazardous_spill'
  | 'blocked_drain'
  | 'missed_pickup'
  | 'other';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'scanner'
  | 'assistant'
  | 'centres'
  | 'collections'
  | 'reports'
  | 'impact'
  | 'collector_portal'
  | 'recycler_portal'
  | 'admin_portal';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  role: UserRole;
  authorizedRoles?: UserRole[];
  language: SupportedLanguage;
  neighborhood: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AdminMarker {
  uid: string;
  displayName: string;
  email: string;
  grantedByUid: string;
  grantedByName: string;
  createdAt?: Timestamp;
}

export type AdminAuditAction = 'promote_admin' | 'revoke_admin' | 'update_roles';

export interface AdminActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  targetUid: string;
  targetName: string;
  targetEmail: string;
  action: AdminAuditAction;
  details: string;
  createdAt?: Timestamp;
}

export interface AdminMetaState {
  adminCount: number;
  updatedAt?: Timestamp;
}

export type NotificationType = 'role_promoted' | 'role_revoked' | 'roles_updated';

export interface UserNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  actorName: string;
  createdAt?: Timestamp;
}

export type InherentStream = 'recyclable' | 'organic' | 'general' | 'hazardous' | 'unknown';

export type MultiLayerRisk = 'low' | 'moderate' | 'high';

export type ConditionLevel =
  | 'clean_intact'
  | 'lightly_soiled'
  | 'damaged_crushed'
  | 'wet_greasy'
  | 'heavily_soiled'
  | 'unverifiable';

export type ContaminationLevel =
  | 'none_visible'
  | 'light'
  | 'moderate'
  | 'heavy'
  | 'unknown';

export type AcceptabilityStatus =
  | 'accepted_if_confirmed'
  | 'clean_before_recycling'
  | 'not_accepted_as_recyclable'
  | 'special_handling'
  | 'uncertain_check_local';

export interface MaterialAssessment {
  itemName: string;
  materialType: string;
  inherentStream: InherentStream;
  resinOrCode: string;
  multiLayerRisk: MultiLayerRisk;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  evidence: string;
  uncertainty: string;
}

export interface ConditionAssessment {
  level: ConditionLevel;
  label: string;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  observations: string;
  visibilityLimit: string;
}

export interface ContaminationAssessment {
  level: ContaminationLevel;
  acceptability: AcceptabilityStatus;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  detectedIssues: string[];
  notes: string;
  canBeCleaned: boolean;
}

export interface DisposalAssessment {
  recommendedCategory: WasteCategory;
  binStream: string;
  acceptedAsRecyclable: boolean;
  guidance: string;
  preparationSteps: string[];
  safetyWarning: string;
  overrideApplied: boolean;
  overrideReason: string;
  estimatedKg: number;
}

export interface WasteScanResult {
  // Structured 4-stage separation
  material: MaterialAssessment;
  condition: ConditionAssessment;
  contamination: ContaminationAssessment;
  disposal: DisposalAssessment;
  overallUncertaintyNote: string;

  // Compatibility summary fields
  itemName: string;
  predictedCategory: WasteCategory;
  materialType: string;
  binStream?: string;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  explanation: string;
  disposalGuidance: string;
  preparationSteps: string[];
  uncertaintyNote: string;
  safetyWarning?: string;
  estimatedKg: number;
}

export interface WasteListing {
  id: string;
  ownerId: string;
  itemName: string;
  predictedCategory: WasteCategory;
  finalCategory: WasteCategory;
  materialType: string;
  inherentStream?: InherentStream;
  conditionLevel?: ConditionLevel;
  contaminationLevel?: ContaminationLevel;
  acceptabilityStatus?: AcceptabilityStatus;
  acceptedAsRecyclable?: boolean;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  conditionConfidencePercent?: number;
  contaminationConfidencePercent?: number;
  uncertaintyNote: string;
  explanation: string;
  disposalGuidance: string;
  userCorrected: boolean;
  correctionNote: string;
  correctedMaterial?: string;
  correctedCondition?: ConditionLevel | '';
  correctedContamination?: ContaminationLevel | '';
  estimatedKg: number;
  status: 'logged' | 'queued' | 'verified';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RecyclingCentre {
  id: string;
  name: string;
  address: string;
  district: string;
  materialsAccepted: string[];
  phone: string;
  hours: string;
  acceptsPickup: boolean;
  isSampleData: boolean;
  verificationStatus: 'sample' | 'verified';
  ownerId: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CollectionRequest {
  id: string;
  citizenId: string;
  citizenName: string;
  materials: string[];
  quantityKg: number;
  location: string;
  preferredDate: string;
  notes: string;
  centreId: string;
  centreName: string;
  collectorId: string;
  collectorName?: string;
  collectorNote?: string;
  status: RequestStatus;
  verifiedKg: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CommunityReport {
  id: string;
  reporterId: string;
  reporterName: string;
  category: ReportCategory;
  description: string;
  location: string;
  hasPhotoAttached: boolean;
  photoSummary: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReportPhotoAttachment {
  ownerId: string;
  mimeType: 'image/jpeg';
  dataUrl: string;
  sizeBytes: number;
  createdAt?: Timestamp;
}

export interface ImpactRecord {
  id: string;
  ownerId: string;
  requestId: string;
  category: 'recyclable' | 'organic' | 'hazardous';
  verifiedKg: number;
  estimatedCo2SavedKg: number;
  centreId: string;
  verifiedByUid: string;
  createdAt?: Timestamp;
}

export interface CommunityImpactSnapshot {
  id: string;
  kind: 'overview' | 'monthly';
  monthKey: string;
  verifiedKg: number;
  recyclableKg: number;
  organicKg: number;
  hazardousKg: number;
  estimatedCo2SavedKg: number;
  verifiedCount: number;
  collectedUnverifiedCount: number;
  pendingCount: number;
  inProgressCount: number;
  cancelledCount: number;
  unverifiedKg: number;
  participatingCitizens: number;
  activeCollectors: number;
  verifiedCentresCount: number;
  sampleCentresCount: number;
  materialBreakdownJson: string;
  updatedAt?: Timestamp;
}

export interface RoleRequest {
  id: string;
  userId: string;
  userName: string;
  requestedRole: 'collector' | 'recycler';
  organizationName: string;
  note: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: SupportedLanguage;
  timestamp: string;
}
