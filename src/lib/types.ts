export type UserRole = 'admin' | 'manager' | 'teacher' | 'parent';

export interface BaseUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  address?: string;
  title?: string;
  nic_no?: string;
  language_preference?: 'Sinhala' | 'English' | 'Tamil';
  created_at?: string;
  updated_at?: string;
}

export interface AdminUser extends BaseUser {
  role: 'admin';
}

export interface ManagerUser extends BaseUser {
  role: 'manager';
}

export interface TeacherUser extends BaseUser {
  role: 'teacher';
  assignedClasses?: string[];
  assignedClass?: string | null;
}

export interface ParentUser extends BaseUser {
  role: 'parent';
  linked_student_ids?: string[];
}

export type UserProfile = AdminUser | ManagerUser | TeacherUser | ParentUser;

export interface Batch {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: 'active' | 'completed' | 'cancelled';
  created_at?: string;
  updated_at?: string;
}

export interface Classroom {
  id: string;
  name: string;
  location: string;
  max_capacity: number;
  enrolled_count: number;
  teacher: TeacherUser | null;
  batch?: Batch | null;
  created_at?: string;
  updated_at?: string;
}

export interface DocumentAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size?: string;
  uploaded_at: string;
}

export interface Student {
  id: string;
  name: string;
  birthday: string;
  gender: string;
  classroom: Classroom | null; // Student කෙනෙකුට Class එකක් assign කර නොමැති විට null විය හැක
  parent_name?: string | null;
  parent_phone?: string;
  parent_nic?: string | null;
  address?: string | null;
  avatar?: string | null;
  documents?: DocumentAttachment[];
  notes?: string | null;
  status: 'active' | 'graduated' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

export interface AttendanceRecord {
  id: string;
  student: Student;
  date: string;
  status: 'present' | 'absent' | 'late';
  check_in_time?: string | null;
  check_out_time?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DailyLog {
  id: string;
  student: Student;
  date: string;
  breakfast_status?: 'eaten' | 'some' | 'not_eaten' | 'no_meal';
  lunch_status?: 'eaten' | 'some' | 'not_eaten' | 'no_meal';
  mood?: 'happy' | 'playful' | 'calm' | 'tired' | 'fussy';
  activities: string[];
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  student_id?: string;
  student: Student;
  parent?: ParentUser | null;
  title: string;
  amount: number;
  due_date: string;
  status: 'paid' | 'pending' | 'overdue';
  paid_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  description?: string;
  receipt_url?: string | null;
  receipt_urls?: string[];
  event_id?: string | null;
  event_title?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GeneralIncome {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Event {
  id: string;
  title: string;
  date: string;
  description?: string;
  budget: number;
  target_contribution: number;
  total_collected: number;
  total_expenses: number;
  status: 'upcoming' | 'completed' | 'cancelled';
  surplus_transferred?: boolean;
  surplus_amount?: number;
  created_at?: string;
  updated_at?: string;
}

export interface EventContribution {
  id: string;
  event_id: string;
  event_title?: string;
  student_id?: string | null;
  student_name?: string | null;
  amount: number;
  date: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SMSNotification {
  id: string;
  recipient_group: string;
  message: string;
  sent_count: number;
  status: 'delivered' | 'failed' | 'pending';
  created_at?: string;
  updated_at?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'admission' | 'payment' | 'message' | string;
  is_read: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  category?: string;
  content: string;
  target_audience: 'all' | 'parents' | 'teachers' | 'management' | 'batch' | 'class' | string;
  target_batch_id?: string | null;
  target_class_id?: string | null;
  target_batch?: { id: string; name: string } | null;
  target_class?: { id: string; name: string; location?: string } | null;
  author: UserProfile | null;
  created_at?: string;
  updated_at?: string;
}

export interface Message {
  id: string;
  sender: UserProfile | null;
  receiver: UserProfile | null;
  content: string;
  created_at: string;
  is_read: boolean;
  updated_at?: string;
}

export interface AdmissionApplication {
  id: string;
  child_name: string;
  child_birthday: string;
  parent_name: string;
  parent_email: string;
  parent_phone: string;
  program_interested: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ActivityLog {
  id: string;
  actor: UserProfile | null; // System actor හෝ deleted profiles සදහා null විය හැක
  action: string;
  entity_type?: string | null;
  entity_id?: string | null;
  description: string;
  created_at: string;
}

export interface SchoolSettings {
  id?: string;
  school_name: string;
  address: string;
  phone: string;
  email: string;
  principal_name: string;
  registration_number: string;
}