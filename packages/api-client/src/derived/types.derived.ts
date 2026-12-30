export type ClientOptions = {
  baseUrl: `${string}://${string}/api/v1` | (string & {});
};

export type RunbookId = string;

export type RunbookDigest = string;

export type RunbookDocument = {
  id: RunbookId;
  locale: AssistantLocale;
  /**
   * At most 256 UTF-8 bytes of visible prose.
   */
  title: string;
  /**
   * At most 16384 UTF-8 bytes; inert plain text. LF and tab are allowed.
   */
  body: string;
};

export type RunbookProvenance = {
  kind: 'operator_authored' | 'licensed_copy' | 'public_domain';
  /**
   * At most 512 UTF-8 bytes of inert source attribution; never fetched.
   */
  source: string;
  /**
   * At most 128 UTF-8 bytes recording the operator's usage basis; not legal certification.
   */
  license: string;
  /**
   * Operator explicitly reviewed rights for the installation's current document use.
   */
  use_reviewed: true;
  /**
   * Explicit operator review for excerpts sent to the installation's configured local processor. Migrated approvals remain reference-only until reapproved.
   */
  assistance_reviewed: boolean;
};

export type RunbookContent = {
  document: RunbookDocument;
  /**
   * Null denotes a legacy revision without recorded provenance; never inferred permission.
   */
  provenance: RunbookProvenance | null;
};

export type RunbookCorpus = {
  id: RunbookId;
  version: number;
  /**
   * Empty only in an exact revocation target stub.
   */
  audience: 'administrators' | 'all_users' | '';
  /**
   * Nonempty for approval; empty for revocation. Combined persisted text is at most 512 KiB.
   */
  documents: Array<RunbookDocument>;
  /**
   * Required recorded review for approval; null only for revocation.
   */
  provenance: RunbookProvenance | null;
};

/**
 * Approval requires version expected_version plus one and valid nonempty prose. Revocation uses current version, digest, empty audience and documents. The deployment body cap can be stricter than material limits.
 */
export type RunbookMaterial = {
  action: 'approve' | 'revoke';
  expected_version: number;
  generation: number;
  /**
   * Empty for approval; server hashes exact submitted prose. Revocation requires the current digest.
   */
  digest: string;
  corpus: RunbookCorpus;
};

export type RunbookPreview = {
  digest: RunbookDigest;
  confirmation_token: Proof;
  expires_at: Timestamp;
};

export type RunbookCommit = {
  material: RunbookMaterial;
  confirmation_token: Proof;
  confirmed: true;
};

export type RunbookRevision = {
  id: RunbookId;
  version: number;
  digest: RunbookDigest;
  audience: 'administrators' | 'all_users';
  approved: boolean;
  generation: number;
  documents: number;
  bytes: number;
  /**
   * Null denotes a legacy revision with no recorded source review.
   */
  provenance: RunbookProvenance | null;
};

export type RunbookCatalog = {
  generation: number;
  version: number;
  revisions: Array<RunbookRevision>;
  maximum_request_bytes: number;
};

export type RunbookReference = {
  corpus_id: RunbookId;
  version: number;
  digest: RunbookDigest;
  document_id: RunbookId;
  locale: AssistantLocale;
  generation: number;
};

export type RunbookSearch = {
  /**
   * At most 256 UTF-8 bytes. Never persisted by this feature.
   */
  query: string;
  locale: AssistantLocale;
  limit: number;
  cursor: string;
};

export type RunbookHit = {
  reference: RunbookReference;
  title: string;
  /**
   * First at most 512 UTF-8 bytes; can contain leading whitespace.
   */
  snippet: string;
};

export type RunbookResults = {
  hits: Array<RunbookHit>;
  next_cursor: string;
};

/**
 * Server-issued opaque private run identity; it grants no authority by itself.
 */
export type AssistantRunId = string;

/**
 * Server-issued owner-private conversation identity; never a caller-selected name.
 */
export type AssistantConversationId = string;

/**
 * Opaque evidence reference retained only with the volatile authorized answer.
 */
export type AssistantCitationId = string;

/**
 * Canonical unsigned decimal zero through 9223372036854775807; no sign or leading zero.
 */
export type AssistantEventCursor = string;

export type AssistantLocale = 'en' | 'fa';

export type AssistantWindowMinutes = 5 | 15 | 60 | 360 | 1440;

export type AssistantRunState =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'interrupted'
  | 'uncertain';

/**
 * One explicit local selected-resource request. Omitted goal means explain_resource. investigate_incident selects a fixed bounded read recipe. Explicit log_consent true requires that goal and a window of at most 15 minutes; logs otherwise remain excluded. Omit conversation_id to start a server-owned conversation; otherwise it must be a live owner-authorized server-issued conversation. Retries retain the first admitted conversation and exact window. Reusing the key with changed question, locale, goal, log consent, selected scope or explicit conversation conflicts. Text loss never authorizes another dispatch, including after restart, session change or pruning.
 */
export type AssistantRunRequest = {
  source_id: SourceId;
  resource_id: ResourceId;
  window_minutes: AssistantWindowMinutes;
  locale: AssistantLocale;
  /**
   * Explicit user question, nonblank valid UTF-8 without NUL, at most 8192 UTF-8 bytes. maxLength bounds Unicode code points and does not replace the independent byte bound. Kept only in bounded volatile memory; never logged, persisted or put in a URL.
   */
  question: string;
  conversation_id?: AssistantConversationId;
  goal?: 'explain_resource' | 'investigate_incident';
  log_consent?: boolean;
  /**
   * Explicit selection of one currently approved same-language guide. Requires operator-reviewed local assistance use. Cannot be combined with logs. Sends a bounded excerpt, never a caller-supplied document body.
   */
  reviewed_document?: {
    consent: true;
    reference: RunbookReference;
  };
};

/**
 * Server-pinned UTC microsecond endpoints, to after from, at most 24 hours apart.
 */
export type AssistantTimeRange = {
  from: Timestamp;
  to: Timestamp;
};

export type AssistantRunScope = {
  source_id: SourceId;
  resource_id: ResourceId;
  window_minutes: AssistantWindowMinutes;
  range: AssistantTimeRange;
};

/**
 * Safe owner-authorized durable state. It contains no question, answer, lease owner, actor digest, profile, credential, provider endpoint or internal configuration version. Usage flags remain truthful for interrupted or uncertain outcomes. The returned version is informational; no assistant request accepts a browser-selected version.
 */
export type AssistantRun = {
  id: AssistantRunId;
  conversation_id: AssistantConversationId;
  goal: 'explain_resource' | 'investigate_incident';
  state: AssistantRunState;
  version: number;
  scope: AssistantRunScope;
  created_at: Timestamp;
  updated_at: Timestamp;
  deadline: Timestamp;
  usage_uncertain: boolean;
  usage_conservative: boolean;
};

export type AssistantCompletedRun = AssistantRun & {
  state: 'completed';
};

export type AssistantActiveRun = AssistantRun & {
  state: 'queued' | 'running';
};

export type AssistantRunReceipt = {
  run: AssistantRun;
};

/**
 * Metadata only for queued or running work whose volatile input remains retained. No answer or citation fields, and no automatic dispatch or resend from polling.
 */
export type AssistantPendingResponse = {
  run: AssistantActiveRun;
  content_state: 'pending';
};

/**
 * Completed metadata whose volatile answer is known to be absent or expired. The stored completed state remains truthful; loss does not rerun the request or recreate content.
 */
export type AssistantLostResponse = {
  run: AssistantCompletedRun;
  content_state: 'volatile_lost';
};

/**
 * Owner-authorized metadata with no publishable content. Failed, cancelled, expired, interrupted and uncertain outcomes retain their distinct run state. A completed result may also be withheld until authority and retained content are established. This state does not claim volatile loss or permit a retry. Uncertain usage requires review and must never be presented as a safe automatic resend.
 */
export type AssistantUnavailableResponse = {
  run: AssistantRun;
  content_state: 'unavailable';
};

/**
 * Nonblank inert text, at most 4096 UTF-8 bytes independently of maxLength. Render as plain text only. Angle brackets, NUL, Markdown link syntax and HTTP links are rejected. It never grants permission for an action or for loading a remote image or URL.
 */
export type AssistantAnswerText = string;

export type AssistantFactSection = {
  kind: 'facts';
  text: AssistantAnswerText;
  citations: Array<AssistantCitationId>;
};

export type AssistantOtherSection = {
  kind: 'hypotheses' | 'gaps' | 'next_checks';
  text: AssistantAnswerText;
  citations: Array<AssistantCitationId>;
};

export type AssistantAnswerSection = AssistantFactSection | AssistantOtherSection;

/**
 * One complete validated answer, at most 64 KiB of serialized UTF-8 JSON, released after current authority checks. Every citation ID must match an actual resolved selected-resource citation returned alongside it. Unknown, duplicate, forged or out-of-scope references fail closed. A hypothesis is not an observation, and missing evidence remains explicit.
 */
export type AssistantAnswer = {
  sections: Array<AssistantAnswerSection>;
};

/**
 * Each read maps to a fixed authorized witness view without a URL, path or raw prose. Document witnesses require a fresh document read and may appear only in hypotheses and next_checks.
 */
export type AssistantResourceCitation = {
  id: AssistantCitationId;
  kind:
    | 'resource'
    | 'health'
    | 'metric'
    | 'event'
    | 'relationship'
    | 'log'
    | 'alert'
    | 'workload'
    | 'document';
  source_id: SourceId;
  resource_id: ResourceId;
  observed_at: Timestamp;
  range: AssistantTimeRange;
  /**
   * Present only for selected document guidance. It is not a live observation or independent read authority.
   */
  document_reference: RunbookReference | null;
};

/**
 * Typed coverage without raw text or invented citation IDs. Unsupported/unavailable families have zero records and complete status; partial applies only to available/stale data.
 */
export type AssistantReadCoverage = {
  tool:
    | 'inventory'
    | 'health'
    | 'metrics'
    | 'events'
    | 'topology'
    | 'alert_history'
    | 'workload_history'
    | 'logs'
    | 'reviewed_document';
  availability: 'available' | 'stale' | 'unavailable' | 'unsupported';
  completeness: 'complete' | 'partial';
  records: number;
  more_available: boolean;
};

/**
 * Investigation requires fixed ordered coverage with record counts equal to actual citations. Explanation omits coverage for inventory-only runs. An explicitly selected document adds one guidance citation and a two-read coverage plan. All references share the admitted selected-resource scope and exact range. Document guidance cannot support facts or gaps or enter the incident observation timeline.
 */
export type AssistantReadyResponse = {
  run: AssistantCompletedRun;
  content_state: 'ready';
  answer: AssistantAnswer;
  citations: Array<AssistantResourceCitation>;
  coverage?: Array<AssistantReadCoverage>;
};

export type AssistantRunResponse =
  | AssistantPendingResponse
  | AssistantLostResponse
  | AssistantUnavailableResponse
  | AssistantReadyResponse;

/**
 * Opaque authenticated owner/session/filter/restore-bound cursor. Not an access grant.
 */
export type AssistantHistoryCursor = string;

/**
 * Safe owner-private retained metadata. No old question, reply, report, session or evidence body is reconstructed.
 */
export type AssistantHistoryEntry = {
  id: AssistantRunId;
  source_id: SourceId;
  resource_id: ResourceId | null;
  goal: 'explain_resource' | 'investigate_incident';
  state: AssistantRunState;
  created_at: Timestamp;
  updated_at: Timestamp;
  range: AssistantTimeRange;
  tool_calls: number;
  inference_calls: number;
  usage_uncertain: boolean;
};

/**
 * Descending creation-time/ID keyset page. Only full pages may carry a next cursor.
 */
export type AssistantHistoryResponse = {
  entries: Array<AssistantHistoryEntry>;
  next_cursor: AssistantHistoryCursor | null;
};

export type AssistantIncidentMetric = {
  name:
    | 'cpu.usage.cores'
    | 'memory.usage.bytes'
    | 'restart.count'
    | 'network.receive.bytes_total'
    | 'network.send.bytes_total'
    | 'cpu.request.cores'
    | 'cpu.limit.cores'
    | 'memory.request.bytes'
    | 'memory.limit.bytes';
  unit: 'cores' | 'bytes' | 'count';
  value: number;
  interval_seconds: number;
};

/**
 * Exact typed chronology. Alert/workload objects occur only for their own family. Unavailable workload samples carry null counts; other families require readable status. Actual sample/occurrence times stay inside the half-open window and distinct from read time. No prose or native provider identity.
 */
export type AssistantIncidentObservation = {
  citation_id: AssistantCitationId;
  kind: 'resource' | 'health' | 'metric' | 'event' | 'relationship' | 'log' | 'alert' | 'workload';
  at: Timestamp;
  time_basis: 'observed' | 'sampled' | 'occurred';
  availability: 'available' | 'stale' | 'unavailable' | 'unsupported';
  completeness: Completeness;
  synthetic: boolean;
  health: '' | 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  metric: AssistantIncidentMetric | null;
  severity: '' | 'trace' | 'debug' | 'info' | 'warning' | 'error' | 'critical' | 'unknown';
  redacted: boolean;
  truncated: boolean;
  alert?: {
    from: 'pending' | 'firing' | 'acknowledged' | 'resolved' | null;
    to: 'pending' | 'firing' | 'acknowledged' | 'resolved';
  };
  workload?: {
    desired: number | null;
    ready: number | null;
  };
};

/**
 * Deterministic presentation rank, never a probability or proven cause. Supporting and later contrary references resolve to this report's actual observations.
 */
export type AssistantIncidentHypothesis = {
  code:
    | 'memory_pressure_possible'
    | 'cpu_pressure_possible'
    | 'restart_related_possible'
    | 'health_problem_possible'
    | 'workload_shortfall_possible';
  rank: number;
  qualified: true;
  supporting: Array<AssistantCitationId>;
  contrary: Array<AssistantCitationId>;
};

/**
 * Volatile selected-resource report. Current unread alert/replica families remain explicit gaps. Suggested reads are inert codes, not routes, commands or tool arguments.
 */
export type AssistantIncidentReport = {
  timeline: Array<AssistantIncidentObservation>;
  hypotheses: Array<AssistantIncidentHypothesis>;
  gaps: Array<
    | 'alerts_not_read'
    | 'workload_history_not_read'
    | 'cause_unproven'
    | 'limited_evidence'
    | 'matching_limits_missing'
    | 'metrics_missing'
    | 'events_missing'
    | 'conflicting_samples'
    | 'restart_counter_reset'
    | 'conflicting_health'
    | 'out_of_window_observation'
  >;
  next_reads: [
    (
      | 'review_health'
      | 'review_metrics'
      | 'review_events'
      | 'review_alert_history'
      | 'review_workload_history'
    ),
    (
      | 'review_health'
      | 'review_metrics'
      | 'review_events'
      | 'review_alert_history'
      | 'review_workload_history'
    ),
    (
      | 'review_health'
      | 'review_metrics'
      | 'review_events'
      | 'review_alert_history'
      | 'review_workload_history'
    ),
    (
      | 'review_health'
      | 'review_metrics'
      | 'review_events'
      | 'review_alert_history'
      | 'review_workload_history'
    ),
    (
      | 'review_health'
      | 'review_metrics'
      | 'review_events'
      | 'review_alert_history'
      | 'review_workload_history'
    ),
  ];
};

export type AssistantIncidentReportReadyResponse = {
  run: AssistantCompletedRun;
  content_state: 'ready';
  report: AssistantIncidentReport;
  citations: Array<AssistantResourceCitation>;
  coverage: Array<AssistantReadCoverage>;
};

export type AssistantIncidentReportResponse =
  | AssistantPendingResponse
  | AssistantLostResponse
  | AssistantUnavailableResponse
  | AssistantIncidentReportReadyResponse;

/**
 * Owner-and-run-scoped status only; no question, answer, citation or evidence fields.
 */
export type AssistantStatusEvent = {
  run_id: AssistantRunId;
  sequence: number;
  version: number;
  state: AssistantRunState;
  at: Timestamp;
};

/**
 * Refetch the private REST status; reset never authorizes a new request or resend.
 */
export type AssistantResetEvent = {
  run_id: AssistantRunId;
  reason: 'replay_gap' | 'cursor_ahead' | 'replay_expired' | 'queue_overflow';
};

export type SourceSettingsRecord = {
  id: SourceId;
  provider: ProviderKind;
  name: DisplayText;
  synthetic: boolean;
  enabled: boolean;
  version: number;
  profile_available: boolean;
};

export type SourceSettingsPage = {
  items: Array<SourceSettingsRecord>;
  page: PageInfo;
};

export type SourcePreviewRequest = {
  enabled: boolean;
};

export type SourceUpdateRequest = {
  enabled: boolean;
  confirmation_token: Proof;
};

export type SourceUpdatePreview = {
  source: SourceSettingsRecord;
  requested_enabled: boolean;
  impact: 'collection.start' | 'collection.stop';
  confirmation_token: Proof;
  expires_at: Timestamp;
};

/**
 * Stable opaque local user identifier.
 */
export type UserId = string;

/**
 * Trimmed local login name compared by its lowercase ASCII canonical form.
 */
export type LoginName = string;

/**
 * Input-only local passphrase of 12 to 128 UTF-8 bytes. The server and browser enforce the byte minimum; the schema maxLength is a separate safe transport character ceiling. The value is neither trimmed nor normalized.
 */
export type Passphrase = string;

/**
 * Short-lived opaque proof kept only in browser memory.
 */
export type Proof = string;

/**
 * Installation-wide version 1 role.
 */
export type UserRole = 'administrator' | 'viewer';

/**
 * Safe local user state with no credential or session material.
 */
export type User = {
  id: UserId;
  login_name: LoginName;
  display_name: DisplayText;
  role: UserRole;
  enabled: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
  /**
   * Optimistic concurrency version used to build the quoted If-Match value.
   */
  version: number;
};

/**
 * Permanently closed or currently available first-run network setup state.
 */
export type SetupState = 'required' | 'closed';

/**
 * Public sign-in choice or explicitly isolated read-only guest fixture.
 */
export type SetupStatus = NormalSetupStatus | GuestDemoStatus;

/**
 * Public observation metadata without a user, session, or authentication proof.
 */
export type GuestDemoStatus = {
  state: 'guest_demo';
  fixture_version: string;
  scenario_step: number;
  observed_at: Timestamp;
};

/**
 * Minimum public state needed to choose setup or sign-in.
 */
export type NormalSetupStatus = {
  state: SetupState;
  bootstrap_proof_required: boolean;
};

/**
 * Exact operation that may consume one pre-auth proof.
 */
export type PreauthPurpose = 'login' | 'setup';

/**
 * Request for a bounded pre-auth proof.
 */
export type PreauthRequest = {
  purpose: PreauthPurpose;
};

/**
 * One-use proof returned separately from its HttpOnly cookie.
 */
export type PreauthResponse = {
  preauth_proof: Proof;
  expires_at: Timestamp;
};

/**
 * First-administrator fields plus the optional operator bootstrap proof.
 */
export type SetupRequest = {
  login_name: LoginName;
  display_name: DisplayText;
  password: Passphrase;
  /**
   * Operator-supplied one-use proof required only when setup status says so.
   */
  bootstrap_proof?: Proof;
};

/**
 * Local sign-in fields with no setup or role input.
 */
export type LoginRequest = {
  login_name: LoginName;
  password: Passphrase;
};

/**
 * Safe current-user state plus a session-bound CSRF proof with no session identifier.
 */
export type SessionContext = {
  user: User;
  csrf_proof: Proof;
  idle_expires_at: Timestamp;
  absolute_expires_at: Timestamp;
};

/**
 * Exact high-risk change bound to a one-use proof.
 */
export type RecentAuthPurpose =
  | 'account.password_change'
  | 'user.create'
  | 'user.update'
  | 'user.delete'
  | 'user.password_reset'
  | 'user.sessions_revoke'
  | 'notification.test'
  | 'source.update'
  | 'operation.execute'
  | 'settings.update'
  | 'configuration.export'
  | 'data.cleanup'
  | 'runbook.manage';

/**
 * Current-password proof request for one exact high-risk purpose.
 */
export type RecentAuthRequest = {
  current_password: Passphrase;
  purpose: RecentAuthPurpose;
};

/**
 * One-use proof bound to the current user, session, and purpose.
 */
export type RecentAuthResponse = {
  recent_auth_proof: Proof;
  purpose: RecentAuthPurpose;
  expires_at: Timestamp;
};

/**
 * Input-only new password for the current user.
 */
export type OwnPassphraseChangeRequest = {
  new_password: Passphrase;
};

/**
 * Fields for one new enabled local user.
 */
export type CreateUserRequest = {
  login_name: LoginName;
  display_name: DisplayText;
  role: UserRole;
  password: Passphrase;
};

/**
 * One or more reviewed local user fields.
 */
export type UpdateUserRequest = {
  login_name?: LoginName;
  display_name?: DisplayText;
  role?: UserRole;
  enabled?: boolean;
};

/**
 * Input-only replacement password for one managed local user.
 */
export type ResetPassphraseRequest = {
  new_password: Passphrase;
};

/**
 * Bounded administrator-only user page with no total-count disclosure.
 */
export type UserPage = {
  items: Array<User>;
  page: PageInfo;
};

/**
 * Current bounded readiness state.
 */
export type ReadinessState = 'ready' | 'not_ready';

export type ConfigurationReadinessCheck = {
  name: 'configuration';
  state: ReadinessState;
};

export type DatabaseReadinessCheck = {
  name: 'database';
  state: ReadinessState;
};

export type ServiceReadinessCheck = {
  name: 'service';
  state: ReadinessState;
};

export type ProductResourceKind = string;

export type HealthSummary = {
  healthy: number;
  degraded: number;
  unhealthy: number;
  unknown: number;
};

export type SourceSummary = {
  id: string;
  provider: 'demo' | 'docker' | 'kubernetes';
  name: string;
  synthetic: boolean;
  fixture_version?: string;
  observed_at: string;
  availability: AvailabilityState;
  completeness: Completeness;
  resource_count: number;
  health: HealthSummary;
};

export type ProductEnvironment = {
  id: string;
  source_id: string;
  provider: 'demo' | 'docker' | 'kubernetes';
  name: string;
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: string;
  synthetic: boolean;
};

export type ProductEnvironmentPage = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductEnvironment>;
  page: PageInfo;
};

export type ProductResource = {
  id: ResourceId;
  provider: 'demo' | 'docker' | 'kubernetes';
  source_id: string;
  environment_id: string;
  kind: ProductResourceKind;
  scope_kind: 'global' | 'project' | 'namespace';
  scope_name?: DisplayText;
  name: string;
  synthetic: boolean;
  observed_at: string;
  health?: HealthState;
  metadata?: ResourceMetadata;
  /**
   * Exact opaque version for supported guarded actions; omitted when unsupported.
   */
  operation_version?: string;
};

export type ProductResourcePage = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductResource>;
  page: PageInfo;
};

/**
 * Reviewed provider facts only; exactly one envelope matching the resource provider.
 */
export type ResourceMetadata = DockerMetadataEnvelope | KubernetesMetadataEnvelope;

export type DockerMetadataEnvelope = {
  docker: DockerResourceMetadata;
};

export type KubernetesMetadataEnvelope = {
  kubernetes: KubernetesResourceMetadata;
};

export type DockerResourceMetadata = {
  engine_version?: string;
  state:
    'created' | 'running' | 'paused' | 'restarting' | 'exited' | 'removing' | 'dead' | 'unknown';
  image?: string;
  health: 'healthy' | 'unhealthy' | 'starting' | 'none' | 'unknown';
  restart_count: number;
  started_at?: string;
  exit_code?: number;
  ports: Array<DockerPortMetadata>;
  mounts: Array<DockerMountMetadata>;
  labels: Array<DockerLabelMetadata>;
  cpu_limit_cores?: number;
  memory_limit_bytes?: number;
};

export type DockerPortMetadata = (
  | {
      host_port: number;
      published?: true;
    }
  | {
      published?: false;
    }
) & {
  container_port: number;
  host_port?: number;
  protocol: 'tcp' | 'udp' | 'sctp';
  published: boolean;
};

export type DockerMountMetadata = {
  type: 'volume' | 'bind' | 'tmpfs';
  target: string;
  read_only: boolean;
};

export type DockerLabelMetadata = (
  | {
      key?: 'com.docker.compose.project' | 'com.docker.compose.service';
      value?: string;
    }
  | {
      key?: 'stackplore.io/depends-on';
    }
) & {
  key: 'com.docker.compose.project' | 'com.docker.compose.service' | 'stackplore.io/depends-on';
  value: string;
};

export type KubernetesResourceMetadata = {
  containers: Array<KubernetesContainerMetadata>;
  conditions: Array<KubernetesConditionMetadata>;
};

export type KubernetesContainerMetadata = {
  name: string;
  state: 'unknown' | 'waiting' | 'running' | 'terminated';
  ready: boolean;
  restart_count: number;
  reason_code?:
    | 'kubernetes.container.waiting'
    | 'kubernetes.container.running'
    | 'kubernetes.container.terminated'
    | 'kubernetes.container.crash_loop'
    | 'kubernetes.container.image_pull'
    | 'kubernetes.container.config_error'
    | 'kubernetes.container.creating'
    | 'kubernetes.container.out_of_memory'
    | 'kubernetes.container.completed'
    | 'kubernetes.container.error';
  cpu_request_cores?: number;
  cpu_limit_cores?: number;
  memory_request_bytes?: number;
  memory_limit_bytes?: number;
};

export type KubernetesConditionMetadata = {
  type:
    | 'ready'
    | 'containers_ready'
    | 'initialized'
    | 'scheduled'
    | 'available'
    | 'progressing'
    | 'replica_failure'
    | 'complete'
    | 'failed';
  status: 'true' | 'false' | 'unknown';
  reason_code?:
    'kubernetes.condition.true' | 'kubernetes.condition.false' | 'kubernetes.condition.unknown';
};

export type ProductResourceHealth = {
  resource_id: ResourceId;
  state: HealthState;
  observed_at: string;
  synthetic: boolean;
  reason_codes: Array<string>;
};

export type ProductRelationship = {
  id: RelationshipId;
  from: ResourceId;
  to: ResourceId;
  kind: 'owns' | 'selects' | 'routes_to' | 'depends_on' | 'mounts' | 'references' | 'member_of';
  direction: 'source_to_target' | 'bidirectional' | 'undirected';
  observed_at: Timestamp;
  synthetic: boolean;
  confidence: number;
  evidence: Array<RelationshipEvidence>;
};

export type ProductRelationshipPage = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductRelationship>;
  page: PageInfo;
};

export type ProductLogRecord = {
  id: LogEntryId;
  resource_id: ResourceId;
  stream: 'stdout' | 'stderr' | 'system' | 'unknown';
  sequence: number;
  severity: 'trace' | 'debug' | 'info' | 'warning' | 'error' | 'critical' | 'unknown';
  timestamp: Timestamp;
  message: string;
  redacted: boolean;
  truncated: boolean;
  synthetic: boolean;
  container?: DisplayText;
};

export type ProductLogPage = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductLogRecord>;
  page: PageInfo;
};

export type ProductMetricSample = {
  id: MetricSampleId;
  resource_id: ResourceId;
  name: MetricName;
  unit: MetricUnit;
  value: number;
  sampled_at: Timestamp;
  interval_seconds: number;
  synthetic: boolean;
};

export type ProductMetricResult = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductMetricSample>;
};

export type ProductHealthHistoryItem = {
  id: string;
  resource_id: ResourceId;
  state: HealthState;
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  synthetic: boolean;
};

export type ProductHealthHistoryResult = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductHealthHistoryItem>;
};

export type ProductMetricHistoryResult = {
  availability: AvailabilityState;
  observed_at: Timestamp;
  completeness: Completeness;
  reason_code?: NamespacedCode;
  items: Array<ProductMetricSample>;
};

export type ProductEvent = {
  id: EventId;
  resource_id?: ResourceId;
  environment_id?: EnvironmentId;
  kind: NamespacedCode;
  severity: EventSeverity;
  reason_code: NamespacedCode;
  summary: string;
  occurred_at: Timestamp;
  observed_at: Timestamp;
  synthetic: boolean;
};

export type ProductEventPage = {
  availability: AvailabilityState;
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
  items: Array<ProductEvent>;
  page: PageInfo;
};

export type ProductAlert = {
  id: AlertId;
  rule_id: AlertRuleId;
  resource_id?: ResourceId;
  environment_id?: EnvironmentId;
  state: AlertState;
  severity: EventSeverity;
  summary_code: NamespacedCode;
  started_at: Timestamp;
  updated_at: Timestamp;
  acknowledged_at?: Timestamp;
  resolved_at?: Timestamp;
  synthetic: boolean;
};

export type ProductAlertPage = {
  items: Array<ProductAlert>;
  page: PageInfo;
};

export type AlertRuleInput = {
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  display_name: string;
  kind:
    | 'resource_unavailable'
    | 'resource_unhealthy'
    | 'restart_threshold'
    | 'cpu_threshold'
    | 'memory_threshold'
    | 'workload_unavailable_replicas'
    | 'event_severity_match'
    | 'provider_connection_lost';
  enabled: boolean;
  severity: EventSeverity;
  comparison_operator?:
    'greater_than' | 'greater_than_or_equal' | 'less_than' | 'less_than_or_equal' | 'equal';
  threshold_value?: number;
  threshold_count?: number;
  /**
   * Covered window; CPU/memory and unavailable replicas use time-weighted means, restart uses observed positive increments. Missing coverage is unknown.
   */
  window_seconds?: number;
  minimum_event_severity?: EventSeverity;
  evaluation_interval_seconds: number;
  pending_for_seconds: number;
};

export type AlertRuleRecord = {
  id: AlertRuleId;
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  display_name: string;
  kind:
    | 'resource_unavailable'
    | 'resource_unhealthy'
    | 'restart_threshold'
    | 'cpu_threshold'
    | 'memory_threshold'
    | 'workload_unavailable_replicas'
    | 'event_severity_match'
    | 'provider_connection_lost';
  enabled: boolean;
  severity: EventSeverity;
  comparison_operator?:
    'greater_than' | 'greater_than_or_equal' | 'less_than' | 'less_than_or_equal' | 'equal';
  threshold_value?: number;
  threshold_count?: number;
  /**
   * Covered window; CPU/memory and unavailable replicas use time-weighted means, restart uses observed positive increments. Missing coverage is unknown.
   */
  window_seconds?: number;
  minimum_event_severity?: EventSeverity;
  evaluation_interval_seconds: number;
  pending_for_seconds: number;
  created_at: Timestamp;
  updated_at: Timestamp;
  version: number;
};

export type AlertRulePage = {
  items: Array<AlertRuleRecord>;
  page: PageInfo;
};

/**
 * Safe in-application notification with optional alert and resource links.
 */
export type ProductNotification = {
  id: NotificationId;
  source_id?: SourceId;
  alert_id?: AlertId;
  resource_id?: ResourceId;
  kind: NamespacedCode;
  severity: EventSeverity;
  summary_code: NamespacedCode;
  created_at: Timestamp;
  synthetic: boolean;
};

/**
 * Newest-first in-application notification page.
 */
export type ProductNotificationPage = {
  items: Array<ProductNotification>;
  page: PageInfo;
};

/**
 * Secret-free operator-owned outbound notification configuration state.
 */
export type NotificationSettingsStatus =
  ConfiguredNotificationSettingsStatus | DisabledNotificationSettingsStatus;

/**
 * Enabled generic webhook with only its safe operator reference exposed.
 */
export type ConfiguredNotificationSettingsStatus = {
  matrix: MatrixNotificationSettingsStatus;
  adapter: 'generic_webhook';
  enabled: true;
  destination_reference_id: string;
  configuration_source: 'operator_environment';
  delivery_semantics: 'at_least_once';
};

/**
 * Disabled generic webhook with no destination material exposed.
 */
export type DisabledNotificationSettingsStatus = {
  matrix: MatrixNotificationSettingsStatus;
  adapter: 'generic_webhook';
  enabled: false;
  configuration_source: 'operator_environment';
  delivery_semantics: 'at_least_once';
};

/**
 * Secret-free Matrix delivery status; origin, room, and access token stay with the operator.
 */
export type MatrixNotificationSettingsStatus =
  ConfiguredMatrixNotificationSettingsStatus | DisabledMatrixNotificationSettingsStatus;

/**
 * Enabled Matrix lane and safe reference.
 */
export type ConfiguredMatrixNotificationSettingsStatus = {
  adapter: 'matrix';
  enabled: true;
  destination_reference_id: string;
};

/**
 * Disabled Matrix lane.
 */
export type DisabledMatrixNotificationSettingsStatus = {
  adapter: 'matrix';
  enabled: false;
};

/**
 * Committed source-scoped change metadata; refetch authoritative paginated HTTP data.
 */
export type ProductAlertChange = {
  id: string;
  source_id: SourceId;
  rule_id: AlertRuleId;
  alert_id?: AlertId;
  kind: 'alert.changed' | 'rule.created' | 'rule.changed' | 'rule.deleted';
  occurred_at: Timestamp;
};

/**
 * alerts.changed.v1 SSE data. Frame ID equals last committed change ID in data.
 */
export type ProductAlertChangesEnvelope = {
  version: 1;
  topic: 'alerts';
  observed_at: Timestamp;
  data: Array<ProductAlertChange>;
};

/**
 * alerts.snapshot.v1 SSE data; data is a bounded first page, never a complete-list claim.
 */
export type ProductAlertSnapshotEnvelope = {
  version: 1;
  topic: 'alerts';
  observed_at: Timestamp;
  data: ProductAlertPage;
};

/**
 * Safe acknowledgement for one durably queued test delivery.
 */
export type NotificationTestResponse = {
  notification_id: NotificationId;
  destination_reference_id: string;
  state: 'queued';
};

/**
 * Newest-first protected audit history page.
 */
export type ProductAuditPage = {
  items: Array<AuditEntry>;
  page: PageInfo;
};

/**
 * Administrator-only detailed readiness with a fixed check order.
 */
export type SystemReadiness = {
  state: ReadinessState;
  checks: [ConfigurationReadinessCheck, DatabaseReadinessCheck, ServiceReadinessCheck];
};

/**
 * Stable bounded machine code. Consumers must handle unknown valid codes.
 */
export type Code = string;

/**
 * Stable bounded domain code with at least two lowercase segments.
 */
export type NamespacedCode = string;

/**
 * Safe request correlation identifier.
 */
export type RequestId = string;

/**
 * UTC RFC 3339 timestamp.
 */
export type Timestamp = string;

/**
 * Opaque server-owned continuation cursor.
 */
export type Cursor = string;

/**
 * Trimmed non-empty display text with a visible base character.
 */
export type DisplayText = string;

/**
 * Empty or trimmed display text with a visible base character.
 */
export type OptionalDisplayText = string;

/**
 * Stable opaque infrastructure source identifier.
 */
export type SourceId = string;

/**
 * Stable opaque environment identifier.
 */
export type EnvironmentId = string;

/**
 * Stable opaque resource identifier.
 */
export type ResourceId = string;

/**
 * Stable opaque relationship identifier.
 */
export type RelationshipId = string;

/**
 * Stable opaque evidence identifier.
 */
export type EvidenceId = string;

/**
 * Stable opaque log entry identifier within its source evidence.
 */
export type LogEntryId = string;

/**
 * Stable opaque metric sample identifier.
 */
export type MetricSampleId = string;

/**
 * Stable opaque infrastructure event identifier.
 */
export type EventId = string;

/**
 * Stable opaque alert rule identifier.
 */
export type AlertRuleId = string;

/**
 * Stable opaque alert identifier.
 */
export type AlertId = string;

/**
 * Stable opaque notification identifier.
 */
export type NotificationId = string;

/**
 * Stable opaque audit entry identifier.
 */
export type AuditEntryId = string;

/**
 * Supported infrastructure provider family.
 */
export type ProviderKind = 'demo' | 'docker' | 'kubernetes';

/**
 * Normalized provider scope family.
 */
export type ScopeKind = 'global' | 'project' | 'namespace';

/**
 * Current support and access state, separate from resource health.
 */
export type AvailabilityState =
  'available' | 'stale' | 'unavailable' | 'unsupported' | 'permission_denied';

/**
 * Normalized resource health state.
 */
export type HealthState = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

/**
 * Result carried by one bounded item of health evidence.
 */
export type EvidenceStatus = 'positive' | 'negative' | 'unknown';

/**
 * Direction represented by a relationship.
 */
export type RelationshipDirection = 'source_to_target' | 'bidirectional' | 'undirected';

/**
 * Normalized relationship meaning shared by all providers.
 */
export type RelationshipKind =
  'owns' | 'selects' | 'routes_to' | 'depends_on' | 'mounts' | 'references' | 'member_of';

/**
 * Reviewed source of relationship evidence.
 */
export type RelationshipProvenance =
  | 'ownership'
  | 'selector'
  | 'route'
  | 'annotation'
  | 'declared_dependency'
  | 'storage_reference'
  | 'network_membership'
  | 'endpoint';

/**
 * Whether evidence is explicit or inferred.
 */
export type EvidenceCertainty = 'explicit' | 'inferred';

/**
 * Fixed normalized metric name for version 1.
 */
export type MetricName =
  | 'cpu.usage.cores'
  | 'memory.usage.bytes'
  | 'network.receive.bytes_total'
  | 'network.send.bytes_total'
  | 'restart.count'
  | 'cpu.request.cores'
  | 'cpu.limit.cores'
  | 'memory.request.bytes'
  | 'memory.limit.bytes';

/**
 * Normalized unit for a metric value.
 */
export type MetricUnit = 'cores' | 'bytes' | 'count';

/**
 * Fixed observation capability set for version 1.
 */
export type CapabilityName =
  | 'inventory.list'
  | 'inventory.detail'
  | 'health.read'
  | 'topology.read'
  | 'log.read'
  | 'log.tail'
  | 'metric.current'
  | 'metric.history'
  | 'event.history'
  | 'event.watch';

/**
 * Provider stream that supplied a log entry.
 */
export type LogStream = 'stdout' | 'stderr' | 'system' | 'unknown';

/**
 * Detected log severity when one can be determined.
 */
export type LogSeverity = 'trace' | 'debug' | 'info' | 'warning' | 'error' | 'critical' | 'unknown';

/**
 * Normalized infrastructure event severity.
 */
export type EventSeverity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

/**
 * Alert lifecycle state.
 */
export type AlertState = 'pending' | 'firing' | 'acknowledged' | 'resolved';

/**
 * Kind of principal responsible for an audited event.
 */
export type AuditActorKind = 'user' | 'system' | 'operator';

/**
 * Safe normalized audit outcome.
 */
export type AuditOutcome = 'intent' | 'success' | 'failure' | 'denied' | 'uncertain';

/**
 * Direction for one operation-owned sort field.
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Whether a bounded provider read returned every allowed result.
 */
export type Completeness = 'complete' | 'partial';

/**
 * Complete provider data that is currently available.
 */
export type AvailableCompleteObservation = {
  state: 'available';
  completeness: 'complete';
  observed_at: Timestamp;
  reason_code?: NamespacedCode;
};

/**
 * Partial provider data that is currently available.
 */
export type AvailablePartialObservation = {
  state: 'available';
  completeness: 'partial';
  observed_at: Timestamp;
  reason_code: NamespacedCode;
};

/**
 * Complete or partial provider data that is no longer current.
 */
export type StaleObservation = {
  state: 'stale';
  completeness: Completeness;
  observed_at: Timestamp;
  reason_code: NamespacedCode;
};

/**
 * Provider data that cannot be returned for a known safe reason.
 */
export type UnavailableObservation = {
  state: 'unavailable' | 'unsupported' | 'permission_denied';
  completeness: 'complete';
  observed_at: Timestamp;
  reason_code: NamespacedCode;
};

/**
 * Valid availability and completeness state for one bounded provider read.
 */
export type ObservationStatus =
  | AvailableCompleteObservation
  | AvailablePartialObservation
  | StaleObservation
  | UnavailableObservation;

/**
 * Safe non-secret configured infrastructure source.
 */
export type InfrastructureSource = {
  id: SourceId;
  provider: ProviderKind;
  /**
   * Human-selected safe source name.
   */
  display_name: DisplayText;
  /**
   * Whether all source evidence is synthetic demonstration data.
   */
  synthetic: boolean;
};

/**
 * Provider-neutral infrastructure environment.
 */
export type Environment = {
  id: EnvironmentId;
  source_id: SourceId;
  provider: ProviderKind;
  /**
   * Safe display name that is not part of identity.
   */
  display_name: DisplayText;
  status: ObservationStatus;
  /**
   * Whether the environment comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Provider-neutral global scope with no identity name.
 */
export type GlobalScope = {
  kind: 'global';
  name: '';
};

/**
 * Provider-neutral project or namespace scope.
 */
export type NamedScope = {
  kind: 'project' | 'namespace';
  /**
   * Safe project or namespace identity name.
   */
  name: DisplayText;
};

/**
 * Valid provider-neutral namespace, project, or global scope.
 */
export type Scope = GlobalScope | NamedScope;

/**
 * Safe public identity for a provider-neutral resource.
 */
export type ResourceIdentity = {
  id: ResourceId;
  provider: ProviderKind;
  source_id: SourceId;
  environment_id: EnvironmentId;
  scope: Scope;
  kind: NamespacedCode;
};

/**
 * Provider-neutral resource with no raw provider payload.
 */
export type Resource = {
  identity: ResourceIdentity;
  /**
   * Safe display name that is not part of identity.
   */
  display_name: DisplayText;
  /**
   * Whether the resource comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * One resource and the availability of its observed state.
 */
export type ResourceSnapshot = {
  resource: Resource;
  status: ObservationStatus;
};

/**
 * One bounded, safe fact used to calculate health.
 */
export type HealthEvidence = {
  id: EvidenceId;
  code: NamespacedCode;
  source_code: NamespacedCode;
  status: EvidenceStatus;
  observed_at: Timestamp;
  /**
   * Whether the evidence comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Known health backed by evidence from readable provider data.
 */
export type KnownHealthSnapshot = {
  resource_id: ResourceId;
  state: 'healthy' | 'degraded' | 'unhealthy';
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
  /**
   * Reviewed evidence only; raw provider objects are forbidden.
   */
  evidence: Array<HealthEvidence>;
};

/**
 * Unknown health from readable provider data, with optional reviewed evidence.
 */
export type DataAllowedUnknownHealthSnapshot = {
  resource_id: ResourceId;
  state: 'unknown';
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
  /**
   * Reviewed evidence only; raw provider objects are forbidden.
   */
  evidence: Array<HealthEvidence>;
};

/**
 * Unknown health when provider data is unavailable, unsupported, or denied.
 */
export type NoDataUnknownHealthSnapshot = {
  resource_id: ResourceId;
  state: 'unknown';
  status: UnavailableObservation;
  /**
   * Empty because the provider state does not allow data.
   */
  evidence: Array<HealthEvidence>;
};

/**
 * Unknown health split by whether the provider state allows data.
 */
export type UnknownHealthSnapshot = DataAllowedUnknownHealthSnapshot | NoDataUnknownHealthSnapshot;

/**
 * Health at one observed point, separate from data availability.
 */
export type HealthSnapshot = KnownHealthSnapshot | UnknownHealthSnapshot;

/**
 * Bounded health snapshots from a data-allowed provider read.
 */
export type DataAllowedHealthResult = {
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
  items: Array<HealthSnapshot>;
};

/**
 * Empty health result when provider data is not allowed.
 */
export type NoDataHealthResult = {
  status: UnavailableObservation;
  items: Array<HealthSnapshot>;
};

/**
 * Health result split by whether the provider status allows data.
 */
export type HealthResult = DataAllowedHealthResult | NoDataHealthResult;

/**
 * Provenance and confidence for one relationship fact.
 */
export type RelationshipEvidence = {
  id: EvidenceId;
  provider: ProviderKind;
  source_id: SourceId;
  provenance: RelationshipProvenance;
  certainty: EvidenceCertainty;
  /**
   * Normalized confidence from zero through one.
   */
  confidence: number;
  observed_at: Timestamp;
  /**
   * Whether the evidence comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Typed edge retaining all bounded evidence.
 */
export type Relationship = {
  id: RelationshipId;
  source_resource_id: ResourceId;
  target_resource_id: ResourceId;
  type: RelationshipKind;
  direction: RelationshipDirection;
  /**
   * Unique evidence retained when equivalent edges are coalesced.
   */
  evidence: Array<RelationshipEvidence>;
  observed_at: Timestamp;
};

/**
 * Page state with a required opaque continuation cursor.
 */
export type MorePageInfo = {
  /**
   * Applied page limit.
   */
  limit: number;
  has_more: true;
  next_cursor: Cursor;
};

/**
 * Final page state with no continuation cursor.
 */
export type FinalPageInfo = {
  /**
   * Applied page limit.
   */
  limit: number;
  has_more: false;
};

/**
 * Valid opaque cursor pagination state with no implied total count.
 */
export type PageInfo = MorePageInfo | FinalPageInfo;

/**
 * Bounded resource page from a data-allowed provider read.
 */
export type DataAllowedResourcePage = {
  /**
   * Resources in requested sort order with ascending resource ID as the stable tie-break.
   */
  items: Array<ResourceSnapshot>;
  page: PageInfo;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
};

/**
 * Empty final resource page when provider data is not allowed.
 */
export type NoDataResourcePage = {
  items: Array<ResourceSnapshot>;
  page: FinalPageInfo;
  status: UnavailableObservation;
};

/**
 * Resource page split by whether the provider status allows data.
 */
export type ResourcePage = DataAllowedResourcePage | NoDataResourcePage;

/**
 * Bounded environment page from a data-allowed provider read.
 */
export type DataAllowedEnvironmentPage = {
  /**
   * Environments ordered by environment ID ascending.
   */
  items: Array<Environment>;
  page: PageInfo;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
};

/**
 * Empty final environment page when provider data is not allowed.
 */
export type NoDataEnvironmentPage = {
  items: Array<Environment>;
  page: FinalPageInfo;
  status: UnavailableObservation;
};

/**
 * Environment page split by whether the provider status allows data.
 */
export type EnvironmentPage = DataAllowedEnvironmentPage | NoDataEnvironmentPage;

/**
 * Bounded relationship page from a data-allowed provider read.
 */
export type DataAllowedRelationshipPage = {
  /**
   * Relationships ordered by relationship ID ascending.
   */
  items: Array<Relationship>;
  page: PageInfo;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
};

/**
 * Empty final relationship page when provider data is not allowed.
 */
export type NoDataRelationshipPage = {
  items: Array<Relationship>;
  page: FinalPageInfo;
  status: UnavailableObservation;
};

/**
 * Relationship page split by whether the provider status allows data.
 */
export type RelationshipPage = DataAllowedRelationshipPage | NoDataRelationshipPage;

/**
 * Bounded, redaction-aware provider log entry.
 */
export type LogEntry = {
  id: LogEntryId;
  resource_id: ResourceId;
  /**
   * Safe container name when the resource has multiple log targets.
   */
  container?: OptionalDisplayText;
  timestamp: Timestamp;
  /**
   * Monotonic order within one bounded read or stream scope.
   */
  sequence: number;
  stream: LogStream;
  severity: LogSeverity;
  /**
   * Safe one-line log text after configured redaction and a 64 KiB byte cap.
   */
  message: string;
  /**
   * Whether the source line exceeded the safe retained byte bound.
   */
  truncated: boolean;
  /**
   * Whether one or more values were removed.
   */
  redacted: boolean;
  /**
   * Whether the entry comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Bounded log page from a data-allowed provider read.
 */
export type DataAllowedLogBatch = {
  /**
   * Log entries ordered by sequence ascending.
   */
  items: Array<LogEntry>;
  page: PageInfo;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
};

/**
 * Empty final log page when provider data is not allowed.
 */
export type NoDataLogBatch = {
  items: Array<LogEntry>;
  page: FinalPageInfo;
  status: UnavailableObservation;
};

/**
 * Log page split by whether the provider status allows data.
 */
export type LogBatch = DataAllowedLogBatch | NoDataLogBatch;

export type MetricSample = (
  | {
      name: 'cpu.usage.cores';
      unit: 'cores';
      value?: number;
    }
  | {
      name: 'memory.usage.bytes';
      unit: 'bytes';
      value?: number;
    }
  | {
      name: 'network.receive.bytes_total';
      unit: 'bytes';
      value?: number;
    }
  | {
      name: 'network.send.bytes_total';
      unit: 'bytes';
      value?: number;
    }
  | {
      name: 'restart.count';
      unit: 'count';
      value?: number;
    }
  | {
      name: 'cpu.request.cores';
      unit: 'cores';
      value?: number;
    }
  | {
      name: 'cpu.limit.cores';
      unit: 'cores';
      value?: number;
    }
  | {
      name: 'memory.request.bytes';
      unit: 'bytes';
      value?: number;
    }
  | {
      name: 'memory.limit.bytes';
      unit: 'bytes';
      value?: number;
    }
) & {
  id: MetricSampleId;
  resource_id: ResourceId;
  name: MetricName;
  unit: MetricUnit;
  /**
   * Finite normalized value. Non-finite values are invalid JSON.
   */
  value: number;
  sampled_at: Timestamp;
  /**
   * Observation interval when the metric needs one.
   */
  interval_seconds?: number;
  /**
   * Whether the sample comes from demonstration data.
   */
  synthetic: boolean;
};

export type CpuUsageMetricSample = MetricSample & {
  name: 'cpu.usage.cores';
  unit: 'cores';
};

export type MemoryUsageMetricSample = MetricSample & {
  name: 'memory.usage.bytes';
  unit: 'bytes';
};

export type NetworkReceiveMetricSample = MetricSample & {
  name: 'network.receive.bytes_total';
  unit: 'bytes';
};

export type NetworkSendMetricSample = MetricSample & {
  name: 'network.send.bytes_total';
  unit: 'bytes';
};

export type RestartCountMetricSample = MetricSample & {
  name: 'restart.count';
  unit: 'count';
};

export type CpuRequestMetricSample = MetricSample & {
  name: 'cpu.request.cores';
  unit: 'cores';
};

export type CpuLimitMetricSample = MetricSample & {
  name: 'cpu.limit.cores';
  unit: 'cores';
};

export type MemoryRequestMetricSample = MetricSample & {
  name: 'memory.request.bytes';
  unit: 'bytes';
};

export type MemoryLimitMetricSample = MetricSample & {
  name: 'memory.limit.bytes';
  unit: 'bytes';
};

/**
 * Unique current metric samples keyed by their fixed normalized names.
 */
export type MetricSampleSet = {
  'cpu.usage.cores'?: CpuUsageMetricSample;
  'memory.usage.bytes'?: MemoryUsageMetricSample;
  'network.receive.bytes_total'?: NetworkReceiveMetricSample;
  'network.send.bytes_total'?: NetworkSendMetricSample;
  'restart.count'?: RestartCountMetricSample;
  'cpu.request.cores'?: CpuRequestMetricSample;
  'cpu.limit.cores'?: CpuLimitMetricSample;
  'memory.request.bytes'?: MemoryRequestMetricSample;
  'memory.limit.bytes'?: MemoryLimitMetricSample;
};

/**
 * Bounded current metric samples from a data-allowed resource read.
 */
export type DataAllowedCurrentMetricSet = {
  resource_id: ResourceId;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
  samples: MetricSampleSet;
};

/**
 * Empty metric sample set used when provider data is not allowed.
 */
export type EmptyMetricSampleSet = {
  [key: string]: never;
};

/**
 * Empty current metric set when resource data is not allowed.
 */
export type NoDataCurrentMetricSet = {
  resource_id: ResourceId;
  status: UnavailableObservation;
  samples: EmptyMetricSampleSet;
};

/**
 * Resource metric set split by whether its status allows data.
 */
export type CurrentMetricSet = DataAllowedCurrentMetricSet | NoDataCurrentMetricSet;

/**
 * Bounded current metrics from a data-allowed provider read.
 */
export type DataAllowedCurrentMetricResult = {
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
  items: Array<CurrentMetricSet>;
};

/**
 * Empty current metric result when provider data is not allowed.
 */
export type NoDataCurrentMetricResult = {
  status: UnavailableObservation;
  items: Array<CurrentMetricSet>;
};

/**
 * Current metric result split by whether the provider status allows data.
 */
export type CurrentMetricResult = DataAllowedCurrentMetricResult | NoDataCurrentMetricResult;

/**
 * Safe provider-neutral infrastructure timeline event.
 */
export type InfrastructureEvent = {
  id: EventId;
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  provider: ProviderKind;
  kind: NamespacedCode;
  severity: EventSeverity;
  occurred_at: Timestamp;
  observed_at: Timestamp;
  summary_code: NamespacedCode;
  /**
   * Bounded event summary after safe filtering.
   */
  message?: OptionalDisplayText;
  /**
   * Whether the event comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Bounded event page from a data-allowed provider read.
 */
export type DataAllowedEventPage = {
  /**
   * Events ordered by occurrence time descending, then event ID ascending.
   */
  items: Array<InfrastructureEvent>;
  page: PageInfo;
  status: AvailableCompleteObservation | AvailablePartialObservation | StaleObservation;
};

/**
 * Empty final event page when provider data is not allowed.
 */
export type NoDataEventPage = {
  items: Array<InfrastructureEvent>;
  page: FinalPageInfo;
  status: UnavailableObservation;
};

/**
 * Event page split by whether the provider status allows data.
 */
export type EventPage = DataAllowedEventPage | NoDataEventPage;

/**
 * Pending or firing alert with no lifecycle completion time.
 */
export type ActiveAlert = {
  id: AlertId;
  rule_id: AlertRuleId;
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  state: 'pending' | 'firing';
  severity: EventSeverity;
  started_at: Timestamp;
  updated_at: Timestamp;
  evidence_from: Timestamp;
  evidence_to: Timestamp;
  summary_code: NamespacedCode;
  /**
   * Whether the alert comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Acknowledged alert with no resolution time.
 */
export type AcknowledgedAlert = {
  id: AlertId;
  rule_id: AlertRuleId;
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  state: 'acknowledged';
  severity: EventSeverity;
  started_at: Timestamp;
  updated_at: Timestamp;
  acknowledged_at: Timestamp;
  evidence_from: Timestamp;
  evidence_to: Timestamp;
  summary_code: NamespacedCode;
  /**
   * Whether the alert comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Resolved alert with an optional prior acknowledgement.
 */
export type ResolvedAlert = {
  id: AlertId;
  rule_id: AlertRuleId;
  source_id: SourceId;
  environment_id?: EnvironmentId;
  resource_id?: ResourceId;
  state: 'resolved';
  severity: EventSeverity;
  started_at: Timestamp;
  updated_at: Timestamp;
  acknowledged_at?: Timestamp;
  resolved_at: Timestamp;
  evidence_from: Timestamp;
  evidence_to: Timestamp;
  summary_code: NamespacedCode;
  /**
   * Whether the alert comes from demonstration data.
   */
  synthetic: boolean;
};

/**
 * Valid provider-neutral alert lifecycle state and evidence window.
 */
export type Alert = ActiveAlert | AcknowledgedAlert | ResolvedAlert;

/**
 * Safe audited user reference with no session data.
 */
export type UserAuditActor = {
  kind: 'user';
  /**
   * Opaque user identifier.
   */
  id: string;
};

/**
 * Safe local operator reference with no session data.
 */
export type OperatorAuditActor = {
  kind: 'operator';
  /**
   * Opaque operator identifier when one exists.
   */
  id?: string;
};

/**
 * System actor with no human identifier.
 */
export type SystemAuditActor = {
  kind: 'system';
};

/**
 * Valid safe actor reference with no session data.
 */
export type AuditActor = UserAuditActor | OperatorAuditActor | SystemAuditActor;

/**
 * Safe typed target reference.
 */
export type AuditTarget = {
  kind: NamespacedCode;
  /**
   * Opaque target identifier when one exists.
   */
  id?: string;
};

/**
 * Safe audit fact with no credential or session material.
 */
export type AuditEntry = {
  id: AuditEntryId;
  occurred_at: Timestamp;
  actor: AuditActor;
  action: NamespacedCode;
  target: AuditTarget;
  outcome: AuditOutcome;
  request_id: RequestId;
  summary_code: NamespacedCode;
};

/**
 * Current inventory list capability status.
 */
export type InventoryListCapability = {
  name: 'inventory.list';
  status: ObservationStatus;
};

/**
 * Current inventory detail capability status.
 */
export type InventoryDetailCapability = {
  name: 'inventory.detail';
  status: ObservationStatus;
};

/**
 * Current health read capability status.
 */
export type HealthReadCapability = {
  name: 'health.read';
  status: ObservationStatus;
};

/**
 * Current topology read capability status.
 */
export type TopologyReadCapability = {
  name: 'topology.read';
  status: ObservationStatus;
};

/**
 * Current log read capability status.
 */
export type LogReadCapability = {
  name: 'log.read';
  status: ObservationStatus;
};

/**
 * Current log tail capability status.
 */
export type LogTailCapability = {
  name: 'log.tail';
  status: ObservationStatus;
};

/**
 * Current metric read capability status.
 */
export type MetricCurrentCapability = {
  name: 'metric.current';
  status: ObservationStatus;
};

/**
 * Current metric history capability status.
 */
export type MetricHistoryCapability = {
  name: 'metric.history';
  status: ObservationStatus;
};

/**
 * Current event history capability status.
 */
export type EventHistoryCapability = {
  name: 'event.history';
  status: ObservationStatus;
};

/**
 * Current event watch capability status.
 */
export type EventWatchCapability = {
  name: 'event.watch';
  status: ObservationStatus;
};

/**
 * Current status of one known observation capability.
 */
export type Capability =
  | InventoryListCapability
  | InventoryDetailCapability
  | HealthReadCapability
  | TopologyReadCapability
  | LogReadCapability
  | LogTailCapability
  | MetricCurrentCapability
  | MetricHistoryCapability
  | EventHistoryCapability
  | EventWatchCapability;

/**
 * Bounded observation capabilities for one source.
 */
export type CapabilitySet = {
  provider: ProviderKind;
  source_id: SourceId;
  items: [
    InventoryListCapability,
    InventoryDetailCapability,
    HealthReadCapability,
    TopologyReadCapability,
    LogReadCapability,
    LogTailCapability,
    MetricCurrentCapability,
    MetricHistoryCapability,
    EventHistoryCapability,
    EventWatchCapability,
  ];
};

/**
 * Safe field failure that never repeats a rejected value.
 */
export type InvalidParameter = {
  /**
   * Request section containing the invalid field.
   */
  location: 'query' | 'path' | 'header' | 'body';
  /**
   * Bounded field name or JSON pointer.
   */
  name: DisplayText;
  code: Code;
};

/**
 * Safe consistent failure body.
 */
export type Problem = {
  /**
   * Stable problem type URI with no request data.
   */
  type: string;
  /**
   * Fixed safe summary for the problem class.
   */
  title: DisplayText;
  /**
   * HTTP status repeated for safe parsing.
   */
  status: number;
  code: Code;
  request_id: RequestId;
  /**
   * Optional fixed safe detail with no rejected value.
   */
  detail?: OptionalDisplayText;
  invalid_parameters?: Array<InvalidParameter>;
};

/**
 * Persisted bounded policy. Alert defaults apply to newly created rules.
 */
export type ApplicationValues = {
  metric_retention_hours: number;
  health_retention_hours: number;
  event_retention_hours: number;
  delivery_retention_hours: number;
  log_line_limit: number;
  default_alert_window_seconds: number;
  default_alert_pending_seconds: number;
};

/**
 * Effective deployment permissions; settings do not enable provider writes.
 */
export type ApplicationMutationMode = {
  enabled: boolean;
  docker_write_enabled: boolean;
  kubernetes_write_enabled: boolean;
};

/**
 * Operator-owned protected retention and global row quota; young and referenced facts cannot expire.
 */
export type ApplicationAuditPolicy = {
  retention_days: number;
  minimum_retention_days: 90;
  quota_rows: number;
  stored_rows: number;
  quota_exceeded: boolean;
  archive_verified_through: string | null;
};

/**
 * Current non-secret settings. Authenticated viewers can read; guests cannot.
 */
export type ApplicationSettingsResponse = {
  version: number;
  updated_at: Timestamp;
  values: ApplicationValues;
  mutation_mode: ApplicationMutationMode;
  audit_policy: ApplicationAuditPolicy;
  application_version: string;
};

export type HistoryClass =
  | 'metric_samples'
  | 'health_history'
  | 'infrastructure_events'
  | 'terminal_notification_deliveries';

/**
 * Frozen cutoff and bounded count; capped means at least the returned count.
 */
export type HistoryImpactClass = {
  name: HistoryClass;
  cutoff: Timestamp;
  eligible_rows: number;
  eligible_rows_capped: boolean;
};

/**
 * Explicit cleanup removes at most one batch. An approved shorter retention policy applies continuously in bounded batches.
 */
export type HistoryImpact = {
  classes: Array<HistoryImpactClass>;
  maximum_rows: 1000;
  backup_required: boolean;
  expiry_policy_changed: boolean;
};

/**
 * Exact proposed values; the current version is required in If-Match.
 */
export type ApplicationPreviewRequest = {
  values: ApplicationValues;
};

/**
 * Two-minute actor/session/version/material-bound one-use confirmation.
 */
export type ApplicationPreviewResponse = {
  settings: ApplicationSettingsResponse;
  requested: ApplicationValues;
  impact: HistoryImpact;
  confirmation_token: Proof;
  expires_at: Timestamp;
};

/**
 * Commit the exact preview. A shorter retention policy requires explicit backup acknowledgement.
 */
export type ApplicationUpdateRequest = {
  values: ApplicationValues;
  confirmation_token: Proof;
  backup_acknowledged: boolean;
};

/**
 * Only the named retention-eligible history classes can be selected.
 */
export type CleanupPreviewRequest = {
  classes: Array<HistoryClass>;
};

/**
 * Frozen retention cutoffs and current policy version; no deletion occurs during preview.
 */
export type CleanupPreviewResponse = {
  policy_version: number;
  impact: HistoryImpact;
  confirmation_token: Proof;
  expires_at: Timestamp;
};

/**
 * Consume one exact preview and data.cleanup grant, with explicit backup acknowledgement.
 */
export type CleanupRequest = {
  confirmation_token: Proof;
  backup_acknowledged: true;
};

/**
 * One approved fixed history cutoff.
 */
export type HistoryCutoff = {
  name: HistoryClass;
  cutoff: Timestamp;
};

/**
 * Committed bounded deletion with a truthful remaining-work flag.
 */
export type CleanupResponse = {
  removed_rows: number;
  remaining_rows: boolean;
  scope: Array<HistoryClass>;
  cutoffs: Array<HistoryCutoff>;
  policy_version: number;
};

/**
 * No caller-supplied fields or destinations are accepted.
 */
export type ConfigurationExportRequest = {
  [key: string]: never;
};

/**
 * Safe source summary; every logical credential reference and host is masked.
 */
export type ConfigurationExportSource = {
  provider: ProviderKind;
  name: DisplayText;
  enabled: boolean;
  profile: string;
  credential_reference: '[masked]';
  host: '[masked]';
};

/**
 * No target, credential or reference value is exported.
 */
export type ConfigurationExportIntegration = {
  kind: 'webhook' | 'matrix';
  enabled: boolean;
  target: '[masked]';
  credential_reference: '[masked]';
};

/**
 * Allowlisted non-secret artifact, at most 65536 encoded bytes. Audit records generation, not delivery to disk.
 */
export type ConfigurationExport = {
  application_version: string;
  settings: ApplicationValues;
  sources: Array<ConfigurationExportSource>;
  notification_integrations: Array<ConfigurationExportIntegration>;
};

export type OperationAction =
  'docker.container_restart' | 'kubernetes.workload_restart' | 'kubernetes.workload_scale';

/**
 * Scaling requires replicas; restart rejects it. No other material parameters exist.
 */
export type OperationParameters = {
  replicas?: number;
};

/**
 * Only stable stored identities and the exact observed version; no endpoint, namespace, host path or command input.
 */
export type OperationPreviewRequest = {
  source_id: SourceId;
  resource_id: ResourceId;
  action: OperationAction;
  expected_version: string;
  parameters: OperationParameters;
};

/**
 * Exact preview material and one-use confirmation; idempotency is carried only in its header.
 */
export type OperationExecuteRequest = {
  source_id: SourceId;
  resource_id: ResourceId;
  action: OperationAction;
  expected_version: string;
  parameters: OperationParameters;
  confirmation_token: Proof;
};

/**
 * Exact target/effect preview with short-lived single-use proof.
 */
export type OperationPreviewData = {
  source_id: SourceId;
  resource_id: ResourceId;
  action: OperationAction;
  expected_version: string;
  parameters: OperationParameters;
  target_name: DisplayText;
  effect_code: NamespacedCode;
  risk_code: NamespacedCode;
  current_replicas?: number;
  confirmation_token: Proof;
  expires_at: Timestamp;
};

/**
 * Guarded infrastructure operation preview.
 */
export type OperationPreviewResponse = {
  data: OperationPreviewData;
};

/**
 * Provider acceptance evidence. Acceptance does not establish a healthy rollout.
 */
export type OperationResult = {
  previous_version: string;
  current_version: string;
  effect_code: NamespacedCode;
};

/**
 * Durable safe outcome. A missing acknowledgement is uncertain and never triggers automatic provider retry.
 */
export type OperationReceipt = {
  id: string;
  source_id: SourceId;
  resource_id: ResourceId;
  action: OperationAction;
  expected_version: string;
  parameters: OperationParameters;
  state: 'in_progress' | 'succeeded' | 'failed' | 'uncertain';
  reason_code?: NamespacedCode;
  created_at: Timestamp;
  updated_at: Timestamp;
  result?: OperationResult;
};

/**
 * Persisted operation state; never includes a user session, raw key or confirmation.
 */
export type OperationResponse = {
  data: OperationReceipt;
};

/**
 * Administrator-only bounded recovery listing; proofs are never URL parameters.
 */
export type OperationPage = {
  data: Array<OperationReceipt>;
  page: PageInfo;
};

/**
 * One owner-private server-issued run reference.
 */
export type AssistantRunId2 = AssistantRunId;

/**
 * One retained reference from the owner-authorized completed answer.
 */
export type AssistantCitationId2 = AssistantCitationId;

/**
 * Fresh cryptographically random 32-byte lowercase hex per explicit request, scoped by a keyed owner-bound digest. Keep only in volatile request memory. Never log it, place it in a URL or save it in browser persistence. A retry reuses the exact key and input; a lost answer never grants permission to resend or silently choose a new key.
 */
export type AssistantIdempotencyKey = string;

/**
 * Canonical nonnegative signed-64-bit decimal position in this owner-private run only. Missing or zero starts an authorized status snapshot. Malformed or overflowing values fail validation. A well-formed future or no-longer-retained position causes reset.
 */
export type AssistantLastEventId = AssistantEventCursor;

/**
 * Exact operator-owned adapter lane; omission selects generic_webhook.
 */
export type NotificationTestAdapter = 'generic_webhook' | 'matrix';

/**
 * Optional safe caller correlation identifier. Invalid values are replaced.
 */
export type RequestId2 = RequestId;

/**
 * Stable opaque local user identifier.
 */
export type UserId2 = UserId;

/**
 * Stable provider-neutral resource identifier.
 */
export type ResourceId2 = ResourceId;

/**
 * Optional exact provider-neutral resource filter.
 */
export type ProductResourceFilter = ResourceId;

/**
 * Selects one configured source. Omission selects the built-in demo source.
 */
export type ProductSourceSelection = SourceId;

/**
 * Last fully handled decimal event ID used for bounded replay after reconnect.
 */
export type LastEventId = string;

/**
 * Strong quoted decimal form of the last observed entity version.
 */
export type IfMatch = string;

export type SourceSettingsId = SourceId;

/**
 * Opaque local account continuation cursor, bounded separately from infrastructure cursors.
 */
export type UserCursor = Cursor;

/**
 * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
 */
export type Cursor2 = Cursor;

/**
 * Requested result count, capped by the server.
 */
export type Limit = number;

/**
 * Bounded plain-text search term, never a query expression.
 */
export type Search = OptionalDisplayText;

/**
 * Exact installation-wide role filter.
 */
export type UserRoleFilter = UserRole;

/**
 * Exact enabled-state filter.
 */
export type UserEnabledFilter = boolean;

/**
 * Repeated values use OR semantics.
 */
export type ProviderFilter = Array<ProviderKind>;

/**
 * Repeated values use OR semantics.
 */
export type SourceFilter = Array<SourceId>;

/**
 * Repeated values use OR semantics.
 */
export type EnvironmentFilter = Array<EnvironmentId>;

/**
 * Repeated bounded resource kind codes use OR semantics.
 */
export type ResourceKindFilter = Array<NamespacedCode>;

/**
 * Repeated values use OR semantics.
 */
export type HealthFilter = Array<HealthState>;

/**
 * Repeated values use OR semantics.
 */
export type AvailabilityFilter = Array<AvailabilityState>;

/**
 * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
 */
export type From = string;

/**
 * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
 */
export type To = string;

/**
 * Direction for the operation-owned sort field.
 */
export type SortDirection2 = SortDirection;

/**
 * One durable opaque operation identity.
 */
export type OperationId = string;

/**
 * Opaque per-action key, bound by a keyed digest. Never place it in a URL or browser persistence.
 */
export type OperationIdempotencyKey = string;

export type ListRunbookCatalogData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/assistant/runbooks';
};

export type ListRunbookCatalogErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListRunbookCatalogError = ListRunbookCatalogErrors[keyof ListRunbookCatalogErrors];

export type ListRunbookCatalogResponses = {
  /**
   * Current authorized document result; never cached.
   */
  200: RunbookCatalog;
};

export type ListRunbookCatalogResponse =
  ListRunbookCatalogResponses[keyof ListRunbookCatalogResponses];

export type PreviewRunbookChangeData = {
  body: RunbookMaterial;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/assistant/runbooks/preview';
};

export type PreviewRunbookChangeErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type PreviewRunbookChangeError =
  PreviewRunbookChangeErrors[keyof PreviewRunbookChangeErrors];

export type PreviewRunbookChangeResponses = {
  /**
   * Current authorized document result; never cached.
   */
  200: RunbookPreview;
};

export type PreviewRunbookChangeResponse =
  PreviewRunbookChangeResponses[keyof PreviewRunbookChangeResponses];

export type CommitRunbookChangeData = {
  body: RunbookCommit;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/assistant/runbooks/commit';
};

export type CommitRunbookChangeErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CommitRunbookChangeError = CommitRunbookChangeErrors[keyof CommitRunbookChangeErrors];

export type CommitRunbookChangeResponses = {
  /**
   * Current authorized document result; never cached.
   */
  200: RunbookRevision;
};

export type CommitRunbookChangeResponse =
  CommitRunbookChangeResponses[keyof CommitRunbookChangeResponses];

export type SearchRunbooksData = {
  body: RunbookSearch;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/assistant/runbooks/search';
};

export type SearchRunbooksErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type SearchRunbooksError = SearchRunbooksErrors[keyof SearchRunbooksErrors];

export type SearchRunbooksResponses = {
  /**
   * Current authorized document result; never cached.
   */
  200: RunbookResults;
};

export type SearchRunbooksResponse = SearchRunbooksResponses[keyof SearchRunbooksResponses];

export type ReadRunbookDocumentData = {
  body: RunbookReference;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/assistant/runbooks/document';
};

export type ReadRunbookDocumentErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ReadRunbookDocumentError = ReadRunbookDocumentErrors[keyof ReadRunbookDocumentErrors];

export type ReadRunbookDocumentResponses = {
  /**
   * Current authorized document result; never cached.
   */
  200: RunbookContent;
};

export type ReadRunbookDocumentResponse =
  ReadRunbookDocumentResponses[keyof ReadRunbookDocumentResponses];

export type GetSetupStatusData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/setup/status';
};

export type GetSetupStatusErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetSetupStatusError = GetSetupStatusErrors[keyof GetSetupStatusErrors];

export type GetSetupStatusResponses = {
  /**
   * Current bounded network setup state.
   */
  200: SetupStatus;
};

export type GetSetupStatusResponse = GetSetupStatusResponses[keyof GetSetupStatusResponses];

export type CreateFirstAdministratorData = {
  body: SetupRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/setup';
};

export type CreateFirstAdministratorErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreateFirstAdministratorError =
  CreateFirstAdministratorErrors[keyof CreateFirstAdministratorErrors];

export type CreateFirstAdministratorResponses = {
  /**
   * Setup completed and a new local session was issued.
   */
  201: SessionContext;
};

export type CreateFirstAdministratorResponse =
  CreateFirstAdministratorResponses[keyof CreateFirstAdministratorResponses];

export type CreatePreauthProofData = {
  body: PreauthRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/preflight';
};

export type CreatePreauthProofErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreatePreauthProofError = CreatePreauthProofErrors[keyof CreatePreauthProofErrors];

export type CreatePreauthProofResponses = {
  /**
   * A bounded pre-auth proof was issued.
   */
  201: PreauthResponse;
};

export type CreatePreauthProofResponse =
  CreatePreauthProofResponses[keyof CreatePreauthProofResponses];

export type LoginData = {
  body: LoginRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/login';
};

export type LoginErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * Local sign-in failed without disclosing account existence or state.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type LoginError = LoginErrors[keyof LoginErrors];

export type LoginResponses = {
  /**
   * A new local session was issued.
   */
  200: SessionContext;
};

export type LoginResponse = LoginResponses[keyof LoginResponses];

export type GetCurrentSessionData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/session';
};

export type GetCurrentSessionErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetCurrentSessionError = GetCurrentSessionErrors[keyof GetCurrentSessionErrors];

export type GetCurrentSessionResponses = {
  /**
   * Current safe session context with no session identifier.
   */
  200: SessionContext;
};

export type GetCurrentSessionResponse =
  GetCurrentSessionResponses[keyof GetCurrentSessionResponses];

export type LogoutData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/logout';
};

export type LogoutErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type LogoutError = LogoutErrors[keyof LogoutErrors];

export type LogoutResponses = {
  /**
   * Current session revoked and its browser cookie cleared.
   */
  204: void;
};

export type LogoutResponse = LogoutResponses[keyof LogoutResponses];

export type CreateRecentAuthGrantData = {
  body: RecentAuthRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/recent-grants';
};

export type CreateRecentAuthGrantErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreateRecentAuthGrantError =
  CreateRecentAuthGrantErrors[keyof CreateRecentAuthGrantErrors];

export type CreateRecentAuthGrantResponses = {
  /**
   * A one-use recent-authentication proof was issued.
   */
  201: RecentAuthResponse;
};

export type CreateRecentAuthGrantResponse =
  CreateRecentAuthGrantResponses[keyof CreateRecentAuthGrantResponses];

export type ChangeOwnPasswordData = {
  body: OwnPassphraseChangeRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/auth/password';
};

export type ChangeOwnPasswordErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ChangeOwnPasswordError = ChangeOwnPasswordErrors[keyof ChangeOwnPasswordErrors];

export type ChangeOwnPasswordResponses = {
  /**
   * Password changed and the current session rotated.
   */
  200: SessionContext;
};

export type ChangeOwnPasswordResponse =
  ChangeOwnPasswordResponses[keyof ChangeOwnPasswordResponses];

export type ListUsersData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Opaque local account continuation cursor, bounded separately from infrastructure cursors.
     */
    cursor?: Cursor;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
    /**
     * Bounded plain-text search term, never a query expression.
     */
    q?: OptionalDisplayText;
    /**
     * Exact installation-wide role filter.
     */
    role?: UserRole;
    /**
     * Exact enabled-state filter.
     */
    enabled?: boolean;
  };
  url: '/users';
};

export type ListUsersErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListUsersError = ListUsersErrors[keyof ListUsersErrors];

export type ListUsersResponses = {
  /**
   * Bounded page of local users in canonical login order.
   */
  200: UserPage;
};

export type ListUsersResponse = ListUsersResponses[keyof ListUsersResponses];

export type CreateUserData = {
  body: CreateUserRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/users';
};

export type CreateUserErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreateUserError = CreateUserErrors[keyof CreateUserErrors];

export type CreateUserResponses = {
  /**
   * Local user created.
   */
  201: User;
};

export type CreateUserResponse = CreateUserResponses[keyof CreateUserResponses];

export type DeleteUserData = {
  body?: never;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    /**
     * Stable opaque local user identifier.
     */
    user_id: UserId;
  };
  query?: never;
  url: '/users/{user_id}';
};

export type DeleteUserErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type DeleteUserError = DeleteUserErrors[keyof DeleteUserErrors];

export type DeleteUserResponses = {
  /**
   * The authenticated local state change completed.
   */
  204: void;
};

export type DeleteUserResponse = DeleteUserResponses[keyof DeleteUserResponses];

export type GetUserData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * Stable opaque local user identifier.
     */
    user_id: UserId;
  };
  query?: never;
  url: '/users/{user_id}';
};

export type GetUserErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetUserError = GetUserErrors[keyof GetUserErrors];

export type GetUserResponses = {
  /**
   * Current safe local user state.
   */
  200: User;
};

export type GetUserResponse = GetUserResponses[keyof GetUserResponses];

export type UpdateUserData = {
  body: UpdateUserRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    /**
     * Stable opaque local user identifier.
     */
    user_id: UserId;
  };
  query?: never;
  url: '/users/{user_id}';
};

export type UpdateUserErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type UpdateUserError = UpdateUserErrors[keyof UpdateUserErrors];

export type UpdateUserResponses = {
  /**
   * Current safe local user state.
   */
  200: User;
};

export type UpdateUserResponse = UpdateUserResponses[keyof UpdateUserResponses];

export type ResetUserPasswordData = {
  body: ResetPassphraseRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    /**
     * Stable opaque local user identifier.
     */
    user_id: UserId;
  };
  query?: never;
  url: '/users/{user_id}/password-reset';
};

export type ResetUserPasswordErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ResetUserPasswordError = ResetUserPasswordErrors[keyof ResetUserPasswordErrors];

export type ResetUserPasswordResponses = {
  /**
   * The authenticated local state change completed.
   */
  204: void;
};

export type ResetUserPasswordResponse =
  ResetUserPasswordResponses[keyof ResetUserPasswordResponses];

export type RevokeUserSessionsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * Stable opaque local user identifier.
     */
    user_id: UserId;
  };
  query?: never;
  url: '/users/{user_id}/sessions';
};

export type RevokeUserSessionsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type RevokeUserSessionsError = RevokeUserSessionsErrors[keyof RevokeUserSessionsErrors];

export type RevokeUserSessionsResponses = {
  /**
   * The authenticated local state change completed.
   */
  204: void;
};

export type RevokeUserSessionsResponse =
  RevokeUserSessionsResponses[keyof RevokeUserSessionsResponses];

export type ListSourcesData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/sources';
};

export type ListSourcesErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListSourcesError = ListSourcesErrors[keyof ListSourcesErrors];

export type ListSourcesResponses = {
  /**
   * Bounded source summaries.
   */
  200: Array<SourceSummary>;
};

export type ListSourcesResponse = ListSourcesResponses[keyof ListSourcesResponses];

export type ListEnvironmentsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    limit?: number;
    cursor?: string;
  };
  url: '/environments';
};

export type ListEnvironmentsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListEnvironmentsError = ListEnvironmentsErrors[keyof ListEnvironmentsErrors];

export type ListEnvironmentsResponses = {
  /**
   * One bounded normalized environment page.
   */
  200: ProductEnvironmentPage;
};

export type ListEnvironmentsResponse = ListEnvironmentsResponses[keyof ListEnvironmentsResponses];

export type ListResourcesData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    search?: string;
    kind?: ProductResourceKind;
    limit?: number;
    cursor?: string;
    sort?: 'name' | 'kind' | 'observed_at';
    direction?: 'asc' | 'desc';
    provider?: ProviderKind;
    environment_id?: EnvironmentId;
    health?: HealthState;
    availability?: AvailabilityState;
    scope_kind?: ScopeKind;
    scope_name?: DisplayText;
  };
  url: '/resources';
};

export type ListResourcesErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListResourcesError = ListResourcesErrors[keyof ListResourcesErrors];

export type ListResourcesResponses = {
  /**
   * One bounded normalized resource page.
   */
  200: ProductResourcePage;
};

export type ListResourcesResponse = ListResourcesResponses[keyof ListResourcesResponses];

export type GetResourceData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * Stable provider-neutral resource identifier.
     */
    resource_id: ResourceId;
  };
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/resources/{resource_id}';
};

export type GetResourceErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetResourceError = GetResourceErrors[keyof GetResourceErrors];

export type GetResourceResponses = {
  /**
   * Resource detail with current health.
   */
  200: ProductResource;
};

export type GetResourceResponse = GetResourceResponses[keyof GetResourceResponses];

export type GetResourceHealthData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * Stable provider-neutral resource identifier.
     */
    resource_id: ResourceId;
  };
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/resources/{resource_id}/health';
};

export type GetResourceHealthErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetResourceHealthError = GetResourceHealthErrors[keyof GetResourceHealthErrors];

export type GetResourceHealthResponses = {
  /**
   * Current health and safe reason codes.
   */
  200: ProductResourceHealth;
};

export type GetResourceHealthResponse =
  GetResourceHealthResponses[keyof GetResourceHealthResponses];

export type GetProductTopologyData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
  };
  url: '/topology';
};

export type GetProductTopologyErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetProductTopologyError = GetProductTopologyErrors[keyof GetProductTopologyErrors];

export type GetProductTopologyResponses = {
  /**
   * One bounded relationship page.
   */
  200: ProductRelationshipPage;
};

export type GetProductTopologyResponse =
  GetProductTopologyResponses[keyof GetProductTopologyResponses];

export type ListProductLogsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
     */
    from?: string;
    /**
     * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
     */
    to?: string;
    /**
     * Exact container name; requires resource_id.
     */
    container?: string;
    /**
     * Read the previous container instance; requires resource_id.
     */
    previous?: boolean;
  };
  url: '/logs';
};

export type ListProductLogsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListProductLogsError = ListProductLogsErrors[keyof ListProductLogsErrors];

export type ListProductLogsResponses = {
  /**
   * One bounded log page.
   */
  200: ProductLogPage;
};

export type ListProductLogsResponse = ListProductLogsResponses[keyof ListProductLogsResponses];

export type DownloadProductLogsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
    /**
     * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
     */
    from?: string;
    /**
     * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
     */
    to?: string;
    /**
     * Exact container name; requires resource_id.
     */
    container?: string;
    /**
     * Read the previous container instance; requires resource_id.
     */
    previous?: boolean;
    /**
     * Case-insensitive search in redacted message text; control and direction-override characters are rejected.
     */
    q?: string;
    severity?: LogSeverity;
  };
  url: '/logs/download';
};

export type DownloadProductLogsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type DownloadProductLogsError = DownloadProductLogsErrors[keyof DownloadProductLogsErrors];

export type DownloadProductLogsResponses = {
  /**
   * Bounded UTF-8 streamed attachment. Inspect the final marker for complete or limited delivery.
   */
  200: string;
};

export type DownloadProductLogsResponse =
  DownloadProductLogsResponses[keyof DownloadProductLogsResponses];

export type GetProductMetricsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
  };
  url: '/metrics/current';
};

export type GetProductMetricsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetProductMetricsError = GetProductMetricsErrors[keyof GetProductMetricsErrors];

export type GetProductMetricsResponses = {
  /**
   * Current bounded metric samples.
   */
  200: ProductMetricResult;
};

export type GetProductMetricsResponse =
  GetProductMetricsResponses[keyof GetProductMetricsResponses];

export type GetProductHealthHistoryData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    resource_id: ResourceId;
    minutes?: number;
    limit?: number;
    /**
     * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
     */
    from?: string;
    /**
     * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
     */
    to?: string;
  };
  url: '/health/history';
};

export type GetProductHealthHistoryErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetProductHealthHistoryError =
  GetProductHealthHistoryErrors[keyof GetProductHealthHistoryErrors];

export type GetProductHealthHistoryResponses = {
  /**
   * Bounded health history in descending timestamp and ascending ID order.
   */
  200: ProductHealthHistoryResult;
};

export type GetProductHealthHistoryResponse =
  GetProductHealthHistoryResponses[keyof GetProductHealthHistoryResponses];

export type GetProductMetricHistoryData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
    minutes?: number;
    limit?: number;
    /**
     * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
     */
    from?: string;
    /**
     * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
     */
    to?: string;
  };
  url: '/metrics/history';
};

export type GetProductMetricHistoryErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetProductMetricHistoryError =
  GetProductMetricHistoryErrors[keyof GetProductMetricHistoryErrors];

export type GetProductMetricHistoryResponses = {
  /**
   * Bounded metric history in ascending sample order.
   */
  200: ProductMetricHistoryResult;
};

export type GetProductMetricHistoryResponse =
  GetProductMetricHistoryResponses[keyof GetProductMetricHistoryResponses];

export type ListProductEventsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Optional exact provider-neutral resource filter.
     */
    resource_id?: ResourceId;
    /**
     * Bounded plain-text search term, never a query expression.
     */
    q?: OptionalDisplayText;
    /**
     * Exact environment within the selected source. Bound to page cursors.
     */
    environment_id?: EnvironmentId;
    /**
     * Exact severity. Bound to page cursors together with search and environment.
     */
    severity?: EventSeverity;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Inclusive UTC start; supplied together with to, with at most six fractional second digits.
     */
    from?: string;
    /**
     * Exclusive UTC end; supplied together with from, with at most six fractional second digits and at most one minute in the future.
     */
    to?: string;
  };
  url: '/events';
};

export type ListProductEventsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListProductEventsError = ListProductEventsErrors[keyof ListProductEventsErrors];

export type ListProductEventsResponses = {
  /**
   * One bounded event page.
   */
  200: ProductEventPage;
};

export type ListProductEventsResponse =
  ListProductEventsResponses[keyof ListProductEventsResponses];

export type ListProductAlertsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
  };
  url: '/alerts';
};

export type ListProductAlertsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListProductAlertsError = ListProductAlertsErrors[keyof ListProductAlertsErrors];

export type ListProductAlertsResponses = {
  /**
   * Current bounded alert page.
   */
  200: ProductAlertPage;
};

export type ListProductAlertsResponse =
  ListProductAlertsResponses[keyof ListProductAlertsResponses];

export type AcknowledgeProductAlertData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    alert_id: AlertId;
  };
  query?: never;
  url: '/alerts/{alert_id}/acknowledge';
};

export type AcknowledgeProductAlertErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type AcknowledgeProductAlertError =
  AcknowledgeProductAlertErrors[keyof AcknowledgeProductAlertErrors];

export type AcknowledgeProductAlertResponses = {
  /**
   * Alert acknowledged.
   */
  200: ProductAlert;
};

export type AcknowledgeProductAlertResponse =
  AcknowledgeProductAlertResponses[keyof AcknowledgeProductAlertResponses];

export type ListAlertRulesData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
  };
  url: '/alert-rules';
};

export type ListAlertRulesErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListAlertRulesError = ListAlertRulesErrors[keyof ListAlertRulesErrors];

export type ListAlertRulesResponses = {
  /**
   * One bounded alert-rule page.
   */
  200: AlertRulePage;
};

export type ListAlertRulesResponse = ListAlertRulesResponses[keyof ListAlertRulesResponses];

export type CreateAlertRuleData = {
  body: AlertRuleInput;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/alert-rules';
};

export type CreateAlertRuleErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreateAlertRuleError = CreateAlertRuleErrors[keyof CreateAlertRuleErrors];

export type CreateAlertRuleResponses = {
  /**
   * Alert rule created.
   */
  201: AlertRuleRecord;
};

export type CreateAlertRuleResponse = CreateAlertRuleResponses[keyof CreateAlertRuleResponses];

export type DeleteAlertRuleData = {
  body?: never;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    rule_id: AlertRuleId;
  };
  query?: never;
  url: '/alert-rules/{rule_id}';
};

export type DeleteAlertRuleErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type DeleteAlertRuleError = DeleteAlertRuleErrors[keyof DeleteAlertRuleErrors];

export type DeleteAlertRuleResponses = {
  /**
   * Alert rule deleted.
   */
  204: void;
};

export type DeleteAlertRuleResponse = DeleteAlertRuleResponses[keyof DeleteAlertRuleResponses];

export type ReplaceAlertRuleData = {
  body: AlertRuleInput;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    rule_id: AlertRuleId;
  };
  query?: never;
  url: '/alert-rules/{rule_id}';
};

export type ReplaceAlertRuleErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ReplaceAlertRuleError = ReplaceAlertRuleErrors[keyof ReplaceAlertRuleErrors];

export type ReplaceAlertRuleResponses = {
  /**
   * Alert rule replaced.
   */
  200: AlertRuleRecord;
};

export type ReplaceAlertRuleResponse = ReplaceAlertRuleResponses[keyof ReplaceAlertRuleResponses];

export type ListNotificationsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
  };
  url: '/notifications';
};

export type ListNotificationsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListNotificationsError = ListNotificationsErrors[keyof ListNotificationsErrors];

export type ListNotificationsResponses = {
  /**
   * Current bounded notification page.
   */
  200: ProductNotificationPage;
};

export type ListNotificationsResponse =
  ListNotificationsResponses[keyof ListNotificationsResponses];

export type GetNotificationSettingsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/settings/notifications';
};

export type GetNotificationSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetNotificationSettingsError =
  GetNotificationSettingsErrors[keyof GetNotificationSettingsErrors];

export type GetNotificationSettingsResponses = {
  /**
   * Current secret-free outbound notification status.
   */
  200: NotificationSettingsStatus;
};

export type GetNotificationSettingsResponse =
  GetNotificationSettingsResponses[keyof GetNotificationSettingsResponses];

export type TestNotificationDeliveryData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Exact operator-owned adapter lane; omission selects generic_webhook.
     */
    adapter?: 'generic_webhook' | 'matrix';
  };
  url: '/settings/notifications/test';
};

export type TestNotificationDeliveryErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type TestNotificationDeliveryError =
  TestNotificationDeliveryErrors[keyof TestNotificationDeliveryErrors];

export type TestNotificationDeliveryResponses = {
  /**
   * Test delivery durably queued.
   */
  202: NotificationTestResponse;
};

export type TestNotificationDeliveryResponse =
  TestNotificationDeliveryResponses[keyof TestNotificationDeliveryResponses];

export type ListSourceSettingsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    limit?: number;
  };
  url: '/settings/sources';
};

export type ListSourceSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListSourceSettingsError = ListSourceSettingsErrors[keyof ListSourceSettingsErrors];

export type ListSourceSettingsResponses = {
  /**
   * Bounded source registry page.
   */
  200: SourceSettingsPage;
};

export type ListSourceSettingsResponse =
  ListSourceSettingsResponses[keyof ListSourceSettingsResponses];

export type PreviewSourceUpdateData = {
  body: SourcePreviewRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    source_id: SourceId;
  };
  query?: never;
  url: '/settings/sources/{source_id}/preview';
};

export type PreviewSourceUpdateErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * Source version changed or requested state is unchanged. Codes source.version_conflict and source.state_unchanged.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * Operator profile unavailable. Code source.profile_unavailable.
   */
  422: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type PreviewSourceUpdateError = PreviewSourceUpdateErrors[keyof PreviewSourceUpdateErrors];

export type PreviewSourceUpdateResponses = {
  /**
   * Exact collection impact and one-use confirmation.
   */
  200: SourceUpdatePreview;
};

export type PreviewSourceUpdateResponse =
  PreviewSourceUpdateResponses[keyof PreviewSourceUpdateResponses];

export type UpdateSourceSettingsData = {
  body: SourceUpdateRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path: {
    source_id: SourceId;
  };
  query?: never;
  url: '/settings/sources/{source_id}';
};

export type UpdateSourceSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * Source version, state or confirmation conflict. Codes source.version_conflict, source.state_unchanged and source.confirmation_rejected.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * Operator profile unavailable. Code source.profile_unavailable.
   */
  422: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type UpdateSourceSettingsError =
  UpdateSourceSettingsErrors[keyof UpdateSourceSettingsErrors];

export type UpdateSourceSettingsResponses = {
  /**
   * Committed source state and new version.
   */
  200: SourceSettingsRecord;
};

export type UpdateSourceSettingsResponse =
  UpdateSourceSettingsResponses[keyof UpdateSourceSettingsResponses];

export type ListAuditEntriesData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
  };
  url: '/audit';
};

export type ListAuditEntriesErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListAuditEntriesError = ListAuditEntriesErrors[keyof ListAuditEntriesErrors];

export type ListAuditEntriesResponses = {
  /**
   * Current bounded audit page.
   */
  200: ProductAuditPage;
};

export type ListAuditEntriesResponse = ListAuditEntriesResponses[keyof ListAuditEntriesResponses];

export type StreamProductHealthData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Last fully handled decimal event ID used for bounded replay after reconnect.
     */
    'Last-Event-ID'?: string;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/streams/health';
};

export type StreamProductHealthErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamProductHealthError = StreamProductHealthErrors[keyof StreamProductHealthErrors];

export type StreamProductHealthResponses = {
  /**
   * UTF-8 SSE frames with monotonic decimal IDs and single-line JSON data.
   */
  200: string;
};

export type StreamProductHealthResponse =
  StreamProductHealthResponses[keyof StreamProductHealthResponses];

export type StreamProductMetricsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Last fully handled decimal event ID used for bounded replay after reconnect.
     */
    'Last-Event-ID'?: string;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/streams/metrics';
};

export type StreamProductMetricsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamProductMetricsError =
  StreamProductMetricsErrors[keyof StreamProductMetricsErrors];

export type StreamProductMetricsResponses = {
  /**
   * UTF-8 SSE frames with monotonic decimal IDs and single-line JSON data.
   */
  200: string;
};

export type StreamProductMetricsResponse =
  StreamProductMetricsResponses[keyof StreamProductMetricsResponses];

export type StreamProductEventsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Last fully handled decimal event ID used for bounded replay after reconnect.
     */
    'Last-Event-ID'?: string;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/streams/events';
};

export type StreamProductEventsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamProductEventsError = StreamProductEventsErrors[keyof StreamProductEventsErrors];

export type StreamProductEventsResponses = {
  /**
   * UTF-8 SSE frames with monotonic decimal IDs and single-line JSON data.
   */
  200: string;
};

export type StreamProductEventsResponse =
  StreamProductEventsResponses[keyof StreamProductEventsResponses];

export type StreamProductLogsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Last fully handled decimal event ID used for bounded replay after reconnect.
     */
    'Last-Event-ID'?: string;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/streams/logs';
};

export type StreamProductLogsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamProductLogsError = StreamProductLogsErrors[keyof StreamProductLogsErrors];

export type StreamProductLogsResponses = {
  /**
   * UTF-8 SSE frames with monotonic decimal IDs and single-line JSON data.
   */
  200: string;
};

export type StreamProductLogsResponse =
  StreamProductLogsResponses[keyof StreamProductLogsResponses];

export type StreamProductAlertsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Last fully handled decimal event ID used for bounded replay after reconnect.
     */
    'Last-Event-ID'?: string;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
  };
  url: '/streams/alerts';
};

export type StreamProductAlertsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamProductAlertsError = StreamProductAlertsErrors[keyof StreamProductAlertsErrors];

export type StreamProductAlertsResponses = {
  /**
   * UTF-8 SSE frames with monotonic decimal IDs and single-line JSON data.
   */
  200: string;
};

export type StreamProductAlertsResponse =
  StreamProductAlertsResponses[keyof StreamProductAlertsResponses];

export type GetSystemReadinessData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/system/readiness';
};

export type GetSystemReadinessErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetSystemReadinessError = GetSystemReadinessErrors[keyof GetSystemReadinessErrors];

export type GetSystemReadinessResponses = {
  /**
   * Detailed bounded service readiness.
   */
  200: SystemReadiness;
};

export type GetSystemReadinessResponse =
  GetSystemReadinessResponses[keyof GetSystemReadinessResponses];

export type GetApplicationSettingsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/settings/application';
};

export type GetApplicationSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetApplicationSettingsError =
  GetApplicationSettingsErrors[keyof GetApplicationSettingsErrors];

export type GetApplicationSettingsResponses = {
  /**
   * Committed bounded response.
   */
  200: ApplicationSettingsResponse;
};

export type GetApplicationSettingsResponse =
  GetApplicationSettingsResponses[keyof GetApplicationSettingsResponses];

export type UpdateApplicationSettingsData = {
  body: ApplicationUpdateRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path?: never;
  query?: never;
  url: '/settings/application';
};

export type UpdateApplicationSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type UpdateApplicationSettingsError =
  UpdateApplicationSettingsErrors[keyof UpdateApplicationSettingsErrors];

export type UpdateApplicationSettingsResponses = {
  /**
   * Committed bounded response.
   */
  200: ApplicationSettingsResponse;
};

export type UpdateApplicationSettingsResponse =
  UpdateApplicationSettingsResponses[keyof UpdateApplicationSettingsResponses];

export type PreviewApplicationSettingsData = {
  body: ApplicationPreviewRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path?: never;
  query?: never;
  url: '/settings/application/previews';
};

export type PreviewApplicationSettingsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type PreviewApplicationSettingsError =
  PreviewApplicationSettingsErrors[keyof PreviewApplicationSettingsErrors];

export type PreviewApplicationSettingsResponses = {
  /**
   * Committed bounded response.
   */
  200: ApplicationPreviewResponse;
};

export type PreviewApplicationSettingsResponse =
  PreviewApplicationSettingsResponses[keyof PreviewApplicationSettingsResponses];

export type PreviewHistoryCleanupData = {
  body: CleanupPreviewRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path?: never;
  query?: never;
  url: '/settings/cleanup/previews';
};

export type PreviewHistoryCleanupErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type PreviewHistoryCleanupError =
  PreviewHistoryCleanupErrors[keyof PreviewHistoryCleanupErrors];

export type PreviewHistoryCleanupResponses = {
  /**
   * Committed bounded response.
   */
  200: CleanupPreviewResponse;
};

export type PreviewHistoryCleanupResponse =
  PreviewHistoryCleanupResponses[keyof PreviewHistoryCleanupResponses];

export type CleanupHistoryData = {
  body: CleanupRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Strong quoted decimal form of the last observed entity version.
     */
    'If-Match': string;
  };
  path?: never;
  query?: never;
  url: '/settings/cleanup';
};

export type CleanupHistoryErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CleanupHistoryError = CleanupHistoryErrors[keyof CleanupHistoryErrors];

export type CleanupHistoryResponses = {
  /**
   * Committed bounded response.
   */
  200: CleanupResponse;
};

export type CleanupHistoryResponse = CleanupHistoryResponses[keyof CleanupHistoryResponses];

export type ExportConfigurationData = {
  body: ConfigurationExportRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/settings/export';
};

export type ExportConfigurationErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ExportConfigurationError = ExportConfigurationErrors[keyof ExportConfigurationErrors];

export type ExportConfigurationResponses = {
  /**
   * Committed bounded response.
   */
  200: ConfigurationExport;
};

export type ExportConfigurationResponse =
  ExportConfigurationResponses[keyof ExportConfigurationResponses];

export type PreviewOperationData = {
  body: OperationPreviewRequest;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: never;
  url: '/operations/previews';
};

export type PreviewOperationErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type PreviewOperationError = PreviewOperationErrors[keyof PreviewOperationErrors];

export type PreviewOperationResponses = {
  /**
   * Committed bounded response.
   */
  200: OperationPreviewResponse;
};

export type PreviewOperationResponse = PreviewOperationResponses[keyof PreviewOperationResponses];

export type ListOperationsData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    /**
     * Selects one configured source. Omission selects the built-in demo source.
     */
    source_id?: SourceId;
    /**
     * Requested result count, capped by the server.
     */
    limit?: number;
    /**
     * Opaque cursor bound to normalized filter and sort state; its issuer owns forward progress.
     */
    cursor?: Cursor;
  };
  url: '/operations';
};

export type ListOperationsErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListOperationsError = ListOperationsErrors[keyof ListOperationsErrors];

export type ListOperationsResponses = {
  /**
   * Committed bounded response.
   */
  200: OperationPage;
};

export type ListOperationsResponse = ListOperationsResponses[keyof ListOperationsResponses];

export type ExecuteOperationData = {
  body: OperationExecuteRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Opaque per-action key, bound by a keyed digest. Never place it in a URL or browser persistence.
     */
    'Idempotency-Key': string;
  };
  path?: never;
  query?: never;
  url: '/operations';
};

export type ExecuteOperationErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ExecuteOperationError = ExecuteOperationErrors[keyof ExecuteOperationErrors];

export type ExecuteOperationResponses = {
  /**
   * Committed bounded response.
   */
  200: OperationResponse;
  /**
   * Committed bounded response.
   */
  202: OperationResponse;
};

export type ExecuteOperationResponse = ExecuteOperationResponses[keyof ExecuteOperationResponses];

export type GetOperationData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * One durable opaque operation identity.
     */
    operation_id: string;
  };
  query?: never;
  url: '/operations/{operation_id}';
};

export type GetOperationErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetOperationError = GetOperationErrors[keyof GetOperationErrors];

export type GetOperationResponses = {
  /**
   * Committed bounded response.
   */
  200: OperationResponse;
};

export type GetOperationResponse = GetOperationResponses[keyof GetOperationResponses];

export type ListAssistantHistoryData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path?: never;
  query?: {
    state?: AssistantRunState;
    limit?: number;
    cursor?: AssistantHistoryCursor;
  };
  url: '/assistant/history';
};

export type ListAssistantHistoryErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ListAssistantHistoryError =
  ListAssistantHistoryErrors[keyof ListAssistantHistoryErrors];

export type ListAssistantHistoryResponses = {
  /**
   * One detached metadata page; null cursor ends pagination.
   */
  200: AssistantHistoryResponse;
};

export type ListAssistantHistoryResponse =
  ListAssistantHistoryResponses[keyof ListAssistantHistoryResponses];

export type CreateAssistantRunData = {
  body: AssistantRunRequest;
  headers: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Fresh cryptographically random 32-byte lowercase hex per explicit request, scoped by a keyed owner-bound digest. Keep only in volatile request memory. Never log it, place it in a URL or save it in browser persistence. A retry reuses the exact key and input; a lost answer never grants permission to resend or silently choose a new key.
     */
    'Idempotency-Key': string;
  };
  path?: never;
  query?: never;
  url: '/assistant/runs';
};

export type CreateAssistantRunErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * The request body media type is not supported.
   */
  415: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CreateAssistantRunError = CreateAssistantRunErrors[keyof CreateAssistantRunErrors];

export type CreateAssistantRunResponses = {
  /**
   * New or matching existing run status; this response never contains content.
   */
  202: AssistantRunReceipt;
};

export type CreateAssistantRunResponse =
  CreateAssistantRunResponses[keyof CreateAssistantRunResponses];

export type GetAssistantRunData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * One owner-private server-issued run reference.
     */
    run_id: AssistantRunId;
  };
  query?: never;
  url: '/assistant/runs/{run_id}';
};

export type GetAssistantRunErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetAssistantRunError = GetAssistantRunErrors[keyof GetAssistantRunErrors];

export type GetAssistantRunResponses = {
  /**
   * Current private metadata or one complete freshly authorized answer.
   */
  200: AssistantRunResponse;
};

export type GetAssistantRunResponse = GetAssistantRunResponses[keyof GetAssistantRunResponses];

export type GetAssistantIncidentReportData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * One owner-private server-issued run reference.
     */
    run_id: AssistantRunId;
  };
  query?: never;
  url: '/assistant/runs/{run_id}/report';
};

export type GetAssistantIncidentReportErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type GetAssistantIncidentReportError =
  GetAssistantIncidentReportErrors[keyof GetAssistantIncidentReportErrors];

export type GetAssistantIncidentReportResponses = {
  /**
   * Private metadata or a complete freshly authorized incident report.
   */
  200: AssistantIncidentReportResponse;
};

export type GetAssistantIncidentReportResponse =
  GetAssistantIncidentReportResponses[keyof GetAssistantIncidentReportResponses];

export type CancelAssistantRunData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * One owner-private server-issued run reference.
     */
    run_id: AssistantRunId;
  };
  query?: never;
  url: '/assistant/runs/{run_id}/cancel';
};

export type CancelAssistantRunErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The request conflicts with the current stable state.
   */
  409: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type CancelAssistantRunError = CancelAssistantRunErrors[keyof CancelAssistantRunErrors];

export type CancelAssistantRunResponses = {
  /**
   * Owner-authorized current run status after the cancellation decision.
   */
  200: AssistantRunReceipt;
};

export type CancelAssistantRunResponse =
  CancelAssistantRunResponses[keyof CancelAssistantRunResponses];

export type ResolveAssistantCitationData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
  };
  path: {
    /**
     * One owner-private server-issued run reference.
     */
    run_id: AssistantRunId;
    /**
     * One retained reference from the owner-authorized completed answer.
     */
    citation_id: AssistantCitationId;
  };
  query?: never;
  url: '/assistant/runs/{run_id}/citations/{citation_id}';
};

export type ResolveAssistantCitationErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type ResolveAssistantCitationError =
  ResolveAssistantCitationErrors[keyof ResolveAssistantCitationErrors];

export type ResolveAssistantCitationResponses = {
  /**
   * One freshly authorized closed resource locator.
   */
  200: AssistantResourceCitation;
};

export type ResolveAssistantCitationResponse =
  ResolveAssistantCitationResponses[keyof ResolveAssistantCitationResponses];

export type StreamAssistantRunStatusData = {
  body?: never;
  headers?: {
    /**
     * Optional safe caller correlation identifier. Invalid values are replaced.
     */
    'X-Request-ID'?: RequestId;
    /**
     * Canonical nonnegative signed-64-bit decimal position in this owner-private run only. Missing or zero starts an authorized status snapshot. Malformed or overflowing values fail validation. A well-formed future or no-longer-retained position causes reset.
     */
    'Last-Event-ID'?: AssistantEventCursor;
  };
  path: {
    /**
     * One owner-private server-issued run reference.
     */
    run_id: AssistantRunId;
  };
  query?: never;
  url: '/assistant/runs/{run_id}/events';
};

export type StreamAssistantRunStatusErrors = {
  /**
   * The request is malformed or fails strict validation.
   */
  400: Problem;
  /**
   * A valid local session is required.
   */
  401: Problem;
  /**
   * The current principal cannot perform the request.
   */
  403: Problem;
  /**
   * The requested safe identifier does not exist.
   */
  404: Problem;
  /**
   * The bounded request body limit was exceeded.
   */
  413: Problem;
  /**
   * A bounded request rate was exceeded.
   */
  429: Problem;
  /**
   * The request failed without exposing internal detail.
   */
  500: Problem;
  /**
   * The service cannot complete the request now.
   */
  503: Problem;
};

export type StreamAssistantRunStatusError =
  StreamAssistantRunStatusErrors[keyof StreamAssistantRunStatusErrors];

export type StreamAssistantRunStatusResponses = {
  /**
   * Bounded UTF-8 status/reset frames with canonical decimal status IDs and single-line JSON data.
   */
  200: string;
};

export type StreamAssistantRunStatusResponse =
  StreamAssistantRunStatusResponses[keyof StreamAssistantRunStatusResponses];
