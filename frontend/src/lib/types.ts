// Bentuk data yang dikirim server (sama dengan nama kolom di database)

export type Role = 'teknisi' | 'pengawas' | 'teknisi_pengawas' | 'admin';
export type Condition = 'baik' | 'rusak' | 'perbaiki';
export type Danger = 'AA' | 'A';
export type ResultKind = 'baik' | 'temuan_a' | 'stop_aa';
export type FixStatus = 'open' | 'in_progress' | 'closed';
export type UnitStatus = 'running' | 'standby' | 'breakdown' | 'inactive';
export type TileState = 'ok' | 'warn' | 'stop' | 'pending' | 'off';

export interface User {
  id: number;
  nrp: string;
  name: string;
  role: Role;
  site_id: number | null;
  company: string | null;
  job_title: string | null;
  phone: string | null;
  must_change_password: boolean;
  notif_mode: 'all' | 'findings';
  notif_site_ids: number[] | null;
  has_signature: boolean;
  signature_png?: string | null;
  /** form yang boleh dibuka (kode); null = semua form */
  form_access?: string[] | null;
}

export interface Site {
  id: number;
  code: string;
  name: string;
  job_site: string | null;
  sort_order: number;
}

export interface ChecklistItem {
  id: number;
  no: number | null;
  text: string;
  hint: string | null;
  danger_code: Danger;
  sort_order: number;
  is_active: boolean;
}

export interface ChecklistSection {
  id: number;
  code: string;
  title: string;
  sort_order: number;
  items: ChecklistItem[];
}

export interface ParamDef {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
}

export interface ShiftInfo {
  shift_date: string;
  shift: 1 | 2;
}

export interface Settings {
  shift1_start: string;
  shift2_start: string;
  require_signature: boolean;
  a_deadline_hours: number;
}

/** Keadaan kabar temuan ke grup WhatsApp (gateway sendiri di server: nomor ditautkan dengan scan QR). */
export interface WhatsappStatus {
  /** sudah ditautkan dan grup tujuan sudah dipilih */
  enabled: boolean;
  /** idle = belum ditautkan, pairing = menunggu scan QR, closed = ditautkan tapi sedang tidak tersambung */
  phase: 'idle' | 'pairing' | 'connecting' | 'open' | 'closed';
  paired: boolean;
  number: string | null;
  name: string | null;
  /** gambar kode QR (data URL) selama phase = pairing */
  qr: string | null;
  error: string | null;
  group: { id: string; name: string } | null;
  last: { at: string; ok: boolean; detail: string | null } | null;
}

export interface Meta {
  server_time: string;
  wita: { date: string; H: number; M: number; minutes: number; time: string };
  shift: ShiftInfo;
  sites: Site[];
  checklist: ChecklistSection[];
  params: ParamDef[];
  settings: Settings;
  version: string;
}

export interface Unit {
  id: number;
  code: string;
  old_code: string | null;
  site_id: number;
  site_code: string;
  site_name: string;
  site_job_site: string | null;
  location: string | null;
  job_site: string | null;
  brand: string | null;
  model: string | null;
  serial_no: string | null;
  engine_model: string | null;
  capacity_kva: number | null;
  rated_kw: number | null;
  rated_voltage: number | null;
  rated_rpm: number | null;
  status: UnitStatus;
  hm_master: number | null;
  notes: string | null;
  // data lengkap ala PMMR (boleh kosong; salinan lama di HP mungkin belum punya)
  made_in?: string | null;
  weight_kg?: number | null;
  engine_serial_no?: string | null;
  engine_hp?: number | null;
  engine_rpm?: number | null;
  alt_brand?: string | null;
  alt_made_in?: string | null;
  alt_type?: string | null;
  alt_serial_no?: string | null;
  alt_phase?: number | null;
  alt_freq?: number | null;
  alt_base_kva?: number | null;
  alt_base_kw?: number | null;
  alt_voltage?: number | null;
  alt_ampere?: number | null;
  alt_cos_phi?: number | null;
  alt_rpm?: number | null;
  alt_avr?: string | null;
  purchase_year?: string | null;
  po_number?: string | null;
  recommendation?: string | null;
  remark?: string | null;
  goh_total?: string | null;
  goh_po_pi?: string | null;
  goh_history?: { year?: string | null; location?: string | null; hm?: number | null }[];
  issue?: string | null;
  sko_expiry?: string | null;
  sko_note?: string | null;
  /** tautan PDF surat genset (mis. Google Drive) */
  sko_url?: string | null;
  slo_url?: string | null;
  /** SLO berlaku sampai (isi awal dari nama file SLO) */
  slo_expiry?: string | null;
  pmmr_group?: 'produksi' | 'arsip';
  pmmr_status?: string | null;
  bib_location?: string | null;
  last_form_id: number | null;
  last_shift_date: string | null;
  last_shift: number | null;
  last_hm_start: number | null;
  last_hm_end: number | null;
  last_result: ResultKind | null;
  last_hm: number | null;
  current_form_id: number | null;
  current_result: ResultKind | null;
  open_aa: number;
  open_a: number;
}

/** Satu baris di halaman Data bulanan (HM dihitung otomatis, kWh diisi manual). */
export interface MonthlyItem {
  id: number;
  code: string;
  old_code: string | null;
  site_id: number;
  site_code: string;
  site_name: string;
  brand: string | null;
  model: string | null;
  status: UnitStatus;
  hm_start: number | null;
  hm_end: number | null;
  hm_source: string | null;
  kwh: number | null;
}

export interface P2HListItem {
  id: number;
  shift_date: string;
  shift: 1 | 2;
  unit_id: number;
  unit_code: string;
  unit_old_code: string | null;
  unit_brand: string | null;
  unit_model: string | null;
  site_id: number;
  site_name: string;
  job_site: string | null;
  location: string | null;
  inspector_name: string;
  inspector_nrp: string | null;
  inspector_company: string | null;
  result: ResultKind;
  n_aa: number;
  n_a: number;
  hm_start: number | null;
  hm_end: number | null;
  filled_at: string;
  submitted_at: string;
  signed: boolean;
  /** sudah diverifikasi (ditandatangani) pengawas */
  verified: boolean;
  n_photos: number;
  sup_name: string | null;
  sup_signed_at: string | null;
  notes: string | null;
}

export interface PhotoRef {
  id: number;
  mime: string;
  size: number;
}

export interface Answer {
  id: number;
  photos: PhotoRef[];
  item_id: number | null;
  section_code: string;
  section_title: string;
  section_order: number;
  item_no: number;
  item_text: string;
  hint: string | null;
  danger_code: Danger;
  condition: Condition;
  note: string | null;
  fix_status: FixStatus | null;
  fix_note: string | null;
  fix_by_name: string | null;
  fix_at: string | null;
  due_at: string | null;
}

export interface FormFull {
  id: number;
  unit_id: number;
  site_id: number;
  shift_date: string;
  shift: 1 | 2;
  user_id: number;
  inspector_name: string;
  inspector_nrp: string | null;
  inspector_company: string | null;
  unit_code: string;
  unit_old_code: string | null;
  unit_brand: string | null;
  unit_model: string | null;
  site_name: string;
  job_site: string | null;
  location: string | null;
  hm_start: number | null;
  hm_end: number | null;
  notes: string | null;
  signature_png: string | null;
  result: ResultKind;
  n_aa: number;
  n_a: number;
  filled_at: string | null;
  submitted_at: string;
  edited_at: string | null;
  edited_by_name: string | null;
  sup_name: string | null;
  sup_nrp: string | null;
  sup_company: string | null;
  sup_signature_png: string | null;
  sup_signed_at: string | null;
  rated_kw: number | null;
  rated_voltage: number | null;
  rated_rpm: number | null;
  capacity_kva: number | null;
}

export interface FormDetail {
  form: FormFull;
  sections: { code: string; title: string; order: number; items: Answer[] }[];
  params: { key: string; label: string; unit: string; idle: number | null; load: number | null }[];
  permissions: { can_edit: boolean; can_sign: boolean; can_unsign: boolean; can_delete: boolean };
}

export interface Finding {
  id: number;
  form_id: number;
  item_id: number | null;
  section_code: string;
  section_title: string;
  item_no: number;
  item_text: string;
  danger_code: Danger;
  condition: Condition;
  note: string | null;
  unit_id: number;
  unit_code: string;
  unit_brand: string | null;
  unit_model: string | null;
  site_id: number;
  site_name: string;
  shift_date: string;
  shift: 1 | 2;
  inspector_name: string;
  last_seen_at: string;
  first_seen_at?: string;
  times: number;
  status: FixStatus;
  maybe_fixed: boolean;
  due_at: string | null;
  hours_open: number | null;
  overdue: boolean;
  fix_note?: string | null;
  fix_by_name?: string | null;
  fix_at?: string | null;
  /** nomor foto kerusakan (dari semua laporan temuan yang sama) */
  photo_ids?: number[];
}

export interface DashUnit {
  id: number;
  code: string;
  old_code: string | null;
  brand: string | null;
  model: string | null;
  status: UnitStatus;
  site_id: number;
  location: string | null;
  form_id: number | null;
  result: ResultKind | null;
  inspector_name: string | null;
  signed: boolean | null;
  filled_at: string | null;
  open_aa: number;
  open_a: number;
  required: boolean;
  done: boolean;
  state: TileState;
}

export interface DashSite {
  id: number;
  code: string;
  name: string;
  required: number;
  done: number;
  missing: number;
  stop: number;
  warn: number;
  findings_30d: { aa: number; a: number };
  units: DashUnit[];
}

export interface Dashboard {
  context: { date: string; shift: 1 | 2; is_current: boolean; current: ShiftInfo };
  kpi: {
    required: number;
    excluded: number;
    done: number;
    missing: number;
    stop: number;
    warn: number;
    ok: number;
    unsigned: number;
    forms_total: number;
    open_findings: number;
    open_aa: number;
    compliance_pct: number;
  };
  sites: DashSite[];
  trend: { date: string; s1: number; s2: number; findings: number; pct: number }[];
  top_items: { item_text: string; danger_code: Danger; section_code: string; n: number; units: number }[];
  open_findings: { total: number; items: Finding[] };
  recent: P2HListItem[];
  generated_at: string;
}

export interface Notice {
  id: number;
  kind: string;
  severity: 'ok' | 'info' | 'warn' | 'danger';
  title: string;
  body: string;
  site_id: number | null;
  unit_id: number | null;
  form_id: number | null;
  /** alamat halaman (form digital selain P2H Genset) */
  path?: string | null;
  created_at: string;
  /** kejadian ini dibuat oleh pengguna yang sedang masuk */
  mine: boolean;
}

/* ---------- form digital serbaguna (tools, arus motor, safety device, ...) ---------- */

export type FormPeriod = 'shift' | 'day' | 'week' | 'biweek' | 'month' | 'quarter' | 'half' | 'none';
export type BucketKind = 'day' | 'week' | 'biweek' | 'month' | 'quarter' | 'half';
export type FormSeverity = 'stop' | 'fix' | 'note';
export type FormItemKind = 'check' | 'measure' | 'input';
export type FormResult = 'ok' | 'finding' | 'stop';

export interface HeaderField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: string[];
  unit?: string;
  /** isi otomatis dari pemeriksaan terakhir (bawaan: teks & pilihan ya, tanggal & angka tidak) */
  prefill?: boolean;
}

export interface FormTypeSummary {
  code: string;
  name: string;
  short_name: string;
  description: string | null;
  icon: string;
  period: FormPeriod;
  subject_label: string;
  subjects: number;
  open_stop: number;
  open_fix: number;
  unverified: number;
  period_label: string | null;
  done_this_period: number | null;
}

export interface FormType {
  id: number;
  code: string;
  name: string;
  short_name: string;
  description: string | null;
  icon: string;
  period: FormPeriod;
  subject_label: string;
  header_fields: HeaderField[];
  fix_hours: number;
  photo_required: boolean;
  filler_label: string;
  verifier_label: string;
  doc_no: string | null;
  is_active: boolean;
  /** kabar ke grup WhatsApp: semua temuan & temuan selesai */
  wa_findings: boolean;
  /** kabar ke grup WhatsApp saat diverifikasi (bawaan mati; form per shift: rekap per site per shift) */
  wa_verify: boolean;
  /** kabar ke grup WhatsApp untuk setiap isian baru, termasuk yang semua baik (form yang jarang diisi) */
  wa_all?: boolean;
  wa_group_id?: string | null;
  wa_group_name?: string | null;
  /** 'tools' = butir berupa alat (nama, model / type / P/N, merek, jumlah, satuan) */
  item_layout?: 'default' | 'tools';
  /** setiap hasil ukur wajib foto sebagai bukti, juga yang dalam batas (grounding) */
  measure_photo?: boolean;
}

/** Data teknis instalasi per titik ukur (form grounding), dicetak di laporan. */
export interface TechAttrs {
  jenis?: string | null;
  air_terminal?: string | null;
  down_conductor?: string | null;
  elektroda?: string | null;
  /** area perlindungan, mis. radius 110 m */
  proteksi?: string | null;
}

/** Data alat pada butir form tools. Keterangan (spec) disusun dari sini. */
export interface ToolAttrs {
  model: string | null;
  brand: string | null;
  qty: number | null;
  qty_unit: string | null;
  note: string | null;
}

export interface FormSubject {
  id: number;
  name: string;
  detail: string | null;
  site_id: number;
  site_name: string;
  is_active: boolean;
  last_id: number | null;
  last_date: string | null;
  last_shift: number | null;
  last_result: FormResult | null;
  last_verified: boolean | null;
  open_stop: number;
  open_fix: number;
  done_now: boolean | null;
  own_items: number;
}

export interface FormOverview {
  type: FormType;
  period: { from: string; to: string; shift: number; label: string } | null;
  shift: ShiftInfo;
  settings: { shift1_start: string; shift2_start: string; require_signature: boolean };
  shared_items: number;
  subjects: FormSubject[];
}

export interface FormItem {
  id: number;
  section_id: number;
  sort_order: number;
  label: string | null;
  text: string;
  spec: string | null;
  kind: FormItemKind;
  severity: FormSeverity;
  good_label: string;
  bad_label: string;
  input_type: 'text' | 'date' | 'number';
  fields: { key: string; label: string }[];
  unit: string | null;
  min_value: number | null;
  max_value: number | null;
  required: boolean;
  needs_photo: boolean;
  is_active: boolean;
  attrs?: (ToolAttrs & { tech?: TechAttrs }) | null;
}

export interface FormSection {
  id: number;
  subject_id: number | null;
  title: string;
  note: string | null;
  sort_order: number;
  items: FormItem[];
}

export interface FormRecordListItem {
  id: number;
  subject_id: number;
  subject_name: string;
  subject_detail: string | null;
  site_id: number;
  site_name: string;
  record_date: string;
  shift: number;
  filler_name: string;
  result: FormResult;
  n_stop: number;
  n_fix: number;
  filled_at: string;
  verified: boolean;
  sup_name: string | null;
  sup_signed_at: string | null;
}

export interface FormAnswer {
  id: number;
  item_id: number | null;
  item_label: string | null;
  item_text: string;
  item_spec: string | null;
  kind: FormItemKind;
  severity: FormSeverity;
  good_label: string | null;
  bad_label: string | null;
  unit: string | null;
  min_value: number | null;
  max_value: number | null;
  condition: 'good' | 'bad' | null;
  values: Record<string, number | string | null> | null;
  note: string | null;
  is_finding: boolean;
  fix_status: FixStatus | null;
  fix_plan_date: string | null;
  fix_note: string | null;
  fix_by_name: string | null;
  fix_at: string | null;
  photos: number[];
  due_at: string | null;
}

export interface FormRecordDetail {
  type: FormType;
  record: FormRecordListItem & {
    user_id: number;
    filler_nrp: string | null;
    header: Record<string, string | number>;
    notes: string | null;
    signature_png: string | null;
    edited_at: string | null;
    edited_by_name: string | null;
    sup_nrp: string | null;
    sup_note: string | null;
    sup_signature_png: string | null;
    submitted_at: string;
  };
  sections: { title: string; order: number; items: FormAnswer[] }[];
  permissions: { can_edit: boolean; can_sign: boolean; can_unsign: boolean; can_delete: boolean; can_fix: boolean };
}

export interface FormFinding {
  id: number;
  record_id: number;
  item_label: string | null;
  item_text: string;
  item_spec: string | null;
  section_title: string;
  kind: FormItemKind;
  severity: FormSeverity;
  bad_label: string | null;
  unit: string | null;
  min_value: number | null;
  max_value: number | null;
  values: Record<string, number | string | null> | null;
  note: string | null;
  fix_status: FixStatus;
  fix_plan_date: string | null;
  fix_note: string | null;
  fix_by_name: string | null;
  fix_at: string | null;
  subject_id: number;
  subject_name: string;
  site_name: string;
  record_date: string;
  shift: number;
  filler_name: string;
  seen_at: string;
  photo_ids: number[];
  due_at: string | null;
  overdue: boolean;
}

export interface UserRow {
  id: number;
  nrp: string;
  name: string;
  role: Role;
  site_id: number | null;
  company: string | null;
  job_title: string | null;
  phone: string | null;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
  has_signature: boolean;
  devices: number;
  form_access: string[] | null;
  /** ID karyawan dan ID perusahaan orang ini di BEATS (laporan hazard); kosong = pakai cadangan di Pengaturan */
  beats_employee_id: number | string | null;
  beats_company_id: number | string | null;
}

/** Pengaturan BEATS per site (ID dari aplikasi BEATS, Form Hazard). */
export interface BeatsSite {
  lokasi: number | null;
  pja: number | null;
  pja_child: number | null;
  ket_lokasi: string;
  lat: number | null;
  lng: number | null;
}

/** Kiriman temuan P2H (A / AA) ke BEATS sebagai laporan Hazard. */
export interface BeatsConfig {
  enabled: boolean;
  url: string;
  api_key_header: string;
  tools_observation: number | null;
  obyek: number | null;
  obyek_detil_default: number | null;
  item_obyek_detil: Record<string, number>;
  quick_action_aa: number | null;
  quick_action_a: number | null;
  sumber_data: number | null;
  status: number | null;
  fallback_company_id: number | null;
  fallback_pic_id: number | null;
  fallback_pelapor_id: number | null;
  sites: Record<string, BeatsSite>;
}

export type BeatsReportStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export interface BeatsInfo {
  config: BeatsConfig;
  active: boolean;
  api_key_set: boolean;
  dummy: Record<string, number>;
  sub_options: { id: number; name: string }[];
  counts: Partial<Record<BeatsReportStatus, number>>;
}

export interface BeatsReport {
  id: number;
  status: BeatsReportStatus;
  attempts: number;
  last_error: string | null;
  hazard_ref: string | null;
  sent_at: string | null;
  created_at: string;
  next_try_at: string;
  /** "P2H Genset" atau nama form digital (mis. Safety Device) */
  source: string;
  /** unit genset / objek form */
  subject: string;
  site_name: string;
  record_date: string;
  /** 1 / 2 = shift; 0 = form tidak per shift */
  shift: number;
  sup_name: string | null;
  /** temuan berat: AA (P2H) / STOP (form digital) */
  severe: boolean;
  /** A / AA (P2H), STOP / Perbaiki (form digital) */
  level: string;
  section_title: string;
  item_no: string | null;
  item_text: string;
  /** alamat isian di aplikasi */
  path: string;
}

/** Isi yang dikirim saat membuat / mengubah P2H */
export interface P2HPayload {
  client_uuid?: string;
  unit_id?: number;
  shift_date?: string;
  shift?: number;
  filled_at?: string;
  /** lokasi HP saat P2H diisi (koordinat laporan hazard BEATS); tidak dikirim bila HP tidak memberi lokasi */
  gps?: { lat: number; lng: number; accuracy: number | null; at: string } | null;
  location?: string | null;
  job_site?: string | null;
  hm_start?: number | null;
  hm_end?: number | null;
  params: Record<string, { idle?: number | null; load?: number | null }>;
  /** photos = foto baru (data URL JPEG); keep_photo_ids = foto lama yang tetap dipakai saat mengubah. Wajib ada foto bila rusak / perbaiki. */
  answers: { item_id: number; condition: Condition; note?: string | null; photos?: string[]; keep_photo_ids?: number[] }[];
  notes?: string | null;
  signature_png?: string | null;
  use_saved_signature?: boolean;
  save_signature?: boolean;
}

export type RekapPeriod = 'week' | 'month' | 'year';

export interface RekapRow {
  total: number;
  baik: number;
  temuan: number;
  stop: number;
  verified: number;
}

export interface RekapPreview {
  period: RekapPeriod | null;
  from: string | null;
  to: string | null;
  title: string;
  subtitle: string;
  sum: RekapRow & { unverified: number; expected: number; compliance: number | null; verify_hours: number | null; close_hours: number | null };
  sites: (RekapRow & { site: string })[];
  bucket_unit: string;
  bucket_kind: 'day' | 'week' | 'month';
  buckets: (RekapRow & { label: string; start: string; end: string; expected: number; pct: number | null })[];
  findings: { aa: number; a: number; closed: number; total: number };
  top_items: { item_text: string; section_title: string; has_stop: boolean; n: number; units: number }[];
  units: { id: number; name: string; site_name: string; total: number; stop: number; fix: number }[];
}

export interface FormStats {
  type: { code: string; short_name: string; period: FormPeriod; fix_hours: number; subject_label: string };
  range: { from: string; to: string; bucket: 'day' | 'week' | 'month'; days: number };
  summary: {
    records: number;
    with_findings: number;
    with_stop: number;
    findings: number;
    verified: number;
    unverified: number;
    verify_hours: number | null;
    closed: number;
    close_hours: number | null;
    open_stop: number;
    open_fix: number;
    overdue: number;
  };
  trend: { start: string; ok: number; finding: number; stop: number }[];
  compliance: {
    kind: BucketKind;
    per: FormPeriod;
    subjects: number;
    expected_per_bucket: number;
    items: { start: string; done: number; expected: number; pct: number }[];
  } | null;
  top_items: { item_text: string; section_title: string; has_stop: boolean; n: number; subjects: number }[];
  subjects: { id: number; name: string; site_name: string; records: number; stop: number; fix: number }[];
  sites: { id: number; name: string; records: number; stop: number; fix: number }[];
}
