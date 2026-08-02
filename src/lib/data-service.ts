import {
  UserProfile,
  AdminUser,
  ManagerUser,
  TeacherUser,
  ParentUser,
  Classroom,
  Batch,
  Student,
  AttendanceRecord,
  DailyLog,
  Invoice,
  Expense,
  Event,
  EventContribution,
  GeneralIncome,
  SMSNotification,
  NotificationItem,
  Announcement,
  Message,
  AdmissionApplication,
  UserRole,
  ActivityLog,
  SchoolSettings,
} from './types';

export type { ActivityLog, SchoolSettings };

class DataService {
  // ── File Storage ────────────────────────────────────────────────────────
  async uploadFileToStorage(
    file: File,
    bucket: string = 'documents',
    folder: string = 'students'
  ): Promise<string | null> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) return null;
      const json = await res.json();
      return json.url || null;
    } catch (error) {
      console.error('[DataService] Upload exception:', error);
      return null;
    }
  }

  async processMultipleFiles(files: File[], bucket: string = 'documents', folder: string = 'expenses'): Promise<string[]> {
    const urls = await Promise.all(files.map((file) => this.uploadFileToStorage(file, bucket, folder)));
    return urls.filter((u): u is string => u !== null);
  }

  async deleteFileFromStorage(
    fileUrl?: string | null,
    defaultBucket: string = 'documents'
  ): Promise<boolean> {
    if (!fileUrl) return false;
    try {
      const res = await fetch('/api/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: fileUrl }),
      });
      return res.ok;
    } catch (err) {
      console.error('[DataService] deleteFileFromStorage error:', err);
      return false;
    }
  }

  // ── Activity Logs ───────────────────────────────────────────────────────
  async getActivityLogs(limit: number = 50): Promise<ActivityLog[]> {
    try {
      const res = await fetch('/api/activity-logs');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).slice(0, limit);
    } catch {
      return [];
    }
  }

  async addActivityLog(
    actor: UserProfile,
    action: string,
    description: string,
    entity_type?: string,
    entity_id?: string
  ): Promise<boolean> {
    try {
      const res = await fetch('/api/activity-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor_id: actor?.id,
          action,
          description,
          entity_type,
          entity_id,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── School Settings ─────────────────────────────────────────────────────
  async getSchoolSettings(): Promise<SchoolSettings | null> {
    try {
      const res = await fetch('/api/school-settings');
      if (!res.ok) return null;
      const json = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  }

  async updateSchoolSettings(settings: Partial<SchoolSettings>): Promise<boolean> {
    try {
      const res = await fetch('/api/school-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Users & Profiles ────────────────────────────────────────────────────
  async getUserByRole(role: UserRole): Promise<UserProfile | null> {
    const profiles = await this.getProfiles();
    return profiles.find((p) => p.role === role) || null;
  }

  async getProfileById(id: string): Promise<UserProfile | null> {
    const profiles = await this.getProfiles();
    return profiles.find((p) => p.id === id) || null;
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) return null;
      const json = await res.json();
      return json.user ? this.mapProfile(json.user) : null;
    } catch {
      return null;
    }
  }

  async getProfiles(): Promise<UserProfile[]> {
    try {
      const res = await fetch('/api/admin/users');
      if (!res.ok) return [];
      const json = await res.json();
      const rawList = json.users || json.data || [];
      return rawList.map((p: any) => this.mapProfile(p)).filter(Boolean) as UserProfile[];
    } catch (err) {
      console.error('[DataService] getProfiles error:', err);
      return [];
    }
  }

  async createProfile(newUser: {
    email: string;
    password?: string;
    full_name: string;
    role: UserRole;
    phone: string;
    avatar_url?: string;
    nic_no?: string;
    address?: string;
  }): Promise<UserProfile | null> {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });

      if (!res.ok) return null;
      const json = await res.json();
      return json.profile ? this.mapProfile(json.profile) : null;
    } catch (err) {
      console.error('[DataService] createProfile exception:', err);
      return null;
    }
  }

  async updateUserProfile(
    userId: string,
    updates: Partial<UserProfile>
  ): Promise<UserProfile | null> {
    try {
      if (updates.avatar_url) {
        const current = await this.getProfileById(userId);
        if (current?.avatar_url && current.avatar_url !== updates.avatar_url) {
          await this.deleteFileFromStorage(current.avatar_url);
        }
      }

      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.profile) return this.mapProfile(json.profile);
      }
    } catch (err) {
      console.error('[DataService] updateUserProfile error:', err);
    }
    return null;
  }

  async updateUserPasswordById(userId: string, password: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/admin/users/${userId}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteProfile(id: string): Promise<boolean> {
    try {
      const profile = await this.getProfileById(id);
      if (profile?.avatar_url) {
        await this.deleteFileFromStorage(profile.avatar_url);
      }
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  private mapProfile(p: any): UserProfile | null {
    if (!p) return null;
    const base = {
      id: p.id || '',
      email: p.email || '',
      full_name: p.full_name || '',
      phone: p.phone || '',
      avatar_url: p.avatar_url || '',
      address: p.address || undefined,
      title: p.title || undefined,
      nic_no: p.nic_no || undefined,
      language_preference: p.language_preference || 'English',
      created_at: p.created_at,
      updated_at: p.updated_at,
    };

    switch (p.role) {
      case 'admin':
        return { ...base, role: 'admin' } as AdminUser;
      case 'manager':
        return { ...base, role: 'manager' } as ManagerUser;
      case 'teacher':
        return {
          ...base,
          role: 'teacher',
          assignedClass: p.assigned_class || p.assignedClass || undefined,
        } as TeacherUser;
      case 'parent':
        return {
          ...base,
          role: 'parent',
          linked_student_ids: p.linked_student_ids || [],
        } as ParentUser;
      default:
        return { ...base, role: p.role || 'manager' } as UserProfile;
    }
  }

  // ── Notifications ───────────────────────────────────────────────────────
  async getNotifications(): Promise<NotificationItem[]> {
    try {
      const [admRes, invRes, ancRes] = await Promise.all([
        fetch('/api/admissions'),
        fetch('/api/invoices'),
        fetch('/api/announcements'),
      ]);

      const [admData, invData, ancData] = await Promise.all([
        admRes.ok ? admRes.json() : { data: [] },
        invRes.ok ? invRes.json() : { data: [] },
        ancRes.ok ? ancRes.json() : { data: [] },
      ]);

      const items: NotificationItem[] = [];

      (admData.data || []).forEach((adm: any) => {
        if (adm.status === 'pending') {
          items.push({
            id: `adm-${adm.id}`,
            title: 'New Admission Application',
            message: `${adm.parent_name} submitted an application for ${adm.child_name}.`,
            time: adm.created_at,
            type: 'admission',
            is_read: false,
          });
        }
      });

      (invData.data || []).forEach((inv: any) => {
        if (inv.status === 'paid') {
          items.push({
            id: `inv-${inv.id}`,
            title: 'Fee Payment Received',
            message: `LKR ${inv.amount} paid for invoice ${inv.invoice_number}.`,
            time: inv.paid_at || inv.updated_at,
            type: 'payment',
            is_read: true,
          });
        }
      });

      (ancData.data || []).forEach((anc: any) => {
        items.push({
          id: `anc-${anc.id}`,
          title: anc.title,
          message: anc.content,
          time: anc.created_at,
          type: 'message',
          is_read: false,
        });
      });

      return items;
    } catch {
      return [];
    }
  }

  async processAvatarFile(file: File): Promise<string> {
    const publicUrl = await this.uploadFileToStorage(file, 'images', 'avatars');
    if (publicUrl) return publicUrl;

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 100;
          canvas.height = 100;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, 100, 100);
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  }

  // ── Batches ─────────────────────────────────────────────────────────────
  async getBatches(): Promise<Batch[]> {
    try {
      const res = await fetch('/api/batches');
      if (!res.ok) return [];
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  }

  async addBatch(batchData: {
    name: string;
    start_date?: string;
    end_date?: string;
    status?: 'active' | 'completed' | 'cancelled';
  }): Promise<Batch | null> {
    try {
      const res = await fetch('/api/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batchData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data || null;
    } catch {
      return null;
    }
  }

  async updateBatch(id: string, batchData: Partial<Batch>): Promise<boolean> {
    try {
      const res = await fetch(`/api/batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batchData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteBatch(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/batches/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Classes ─────────────────────────────────────────────────────────────
  async getClasses(): Promise<Classroom[]> {
    try {
      const res = await fetch('/api/classes');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((c: any) => this.mapClassroom(c));
    } catch {
      return [];
    }
  }

  private mapClassroom(c: any): Classroom {
    return {
      id: c.id,
      name: c.name,
      location: c.location,
      max_capacity: c.max_capacity,
      enrolled_count: c.enrolled_count || 0,
      teacher: c.teacher ? (this.mapProfile(c.teacher) as TeacherUser) : null,
      batch: c.batch ? { ...c.batch } : undefined,
      created_at: c.created_at,
      updated_at: c.updated_at,
    };
  }

  async addClass(classData: {
    name: string;
    location: string;
    max_capacity: number;
    teacher_id?: string;
    batch_id?: string;
  }): Promise<Classroom | null> {
    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(classData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data ? this.mapClassroom(json.data) : null;
    } catch {
      return null;
    }
  }

  async updateClass(
    id: string,
    classData: Partial<{ name: string; location: string; max_capacity: number; teacher_id: string; batch_id: string }>
  ): Promise<boolean> {
    try {
      const res = await fetch(`/api/classes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(classData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteClass(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/classes/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Students ────────────────────────────────────────────────────────────
  async getStudents(classId?: string, batchId?: string, includeGraduated?: boolean): Promise<Student[]> {
    try {
      let url = '/api/students?';
      if (batchId) url += `batchId=${encodeURIComponent(batchId)}&`;
      if (classId) url += `classId=${encodeURIComponent(classId)}&`;
      if (includeGraduated) url += `includeGraduated=true&`;

      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      let list = (json.data || []).map((s: any) => this.mapStudent(s));
      if (classId) {
        list = list.filter((s: Student) => s.classroom?.id === classId);
      }
      return list;
    } catch {
      return [];
    }
  }

  private mapStudent(s: any): Student {
    return {
      id: s.id,
      name: s.name,
      birthday: s.birthday,
      gender: s.gender,
      classroom: s.classroom ? this.mapClassroom(s.classroom) : null,
      parent_name: s.parent_name || null,
      parent_phone: s.parent_phone || '',
      parent_nic: s.parent_nic || null,
      address: s.address || null,
      avatar: s.avatar || null,
      documents: s.documents || [],
      notes: s.notes || null,
      status: s.status as Student['status'],
      created_at: s.created_at,
      updated_at: s.updated_at,
    };
  }

  async addStudent(studentData: {
    name: string;
    birthday: string;
    gender: string;
    classroom_id: string;
    parent_phone: string;
    parent_name?: string;
    parent_nic?: string;
    address?: string;
    avatar?: string;
    documents?: any[];
    notes?: string;
  }): Promise<Student | null> {
    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data ? this.mapStudent(json.data) : null;
    } catch {
      return null;
    }
  }

  async updateStudent(studentId: string, studentData: Partial<Student>): Promise<boolean> {
    try {
      const existingList = await this.getStudents();
      const existing = existingList.find((s) => s.id === studentId);

      if (existing) {
        // Cleanup old avatar if changed
        if (studentData.avatar !== undefined && existing.avatar && existing.avatar !== studentData.avatar) {
          await this.deleteFileFromStorage(existing.avatar);
        }

        // Cleanup removed documents if new documents array provided
        if (studentData.documents !== undefined && existing.documents && existing.documents.length > 0) {
          const newDocUrls = new Set((studentData.documents || []).map((d) => d.url));
          for (const doc of existing.documents) {
            if (doc.url && !newDocUrls.has(doc.url)) {
              await this.deleteFileFromStorage(doc.url);
            }
          }
        }
      }

      const res = await fetch(`/api/students/${studentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteStudent(studentId: string): Promise<boolean> {
    try {
      const existingList = await this.getStudents();
      const existing = existingList.find((s) => s.id === studentId);
      if (existing) {
        if (existing.avatar) {
          await this.deleteFileFromStorage(existing.avatar);
        }
        if (existing.documents && existing.documents.length > 0) {
          for (const doc of existing.documents) {
            if (doc.url) await this.deleteFileFromStorage(doc.url);
          }
        }
      }

      const res = await fetch(`/api/students/${studentId}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Attendance ──────────────────────────────────────────────────────────
  async getAttendance(dateStr?: string, classId?: string): Promise<AttendanceRecord[]> {
    try {
      const params = new URLSearchParams();
      if (dateStr) params.append('date', dateStr);
      if (classId) params.append('classId', classId);
      const queryString = params.toString();

      const url = queryString ? `/api/attendance?${queryString}` : '/api/attendance';
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((a: any) => ({
        id: a.id,
        student: a.student ? this.mapStudent(a.student) : ({ id: a.student_id } as Student),
        student_id: a.student_id || a.student?.id,
        date: a.date,
        status: a.status,
        check_in_time: a.check_in_time,
        check_out_time: a.check_out_time,
        notes: a.notes,
        created_at: a.created_at,
        updated_at: a.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async getTodayAttendance(classId?: string, dateStr?: string): Promise<AttendanceRecord[]> {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    return this.getAttendance(targetDate, classId);
  }

  async markAttendance(records: {
    student_id: string;
    date: string;
    status: 'present' | 'absent' | 'late';
    check_in_time?: string;
    notes?: string;
  }[]): Promise<boolean> {
    try {
      await Promise.all(
        records.map((r) =>
          fetch('/api/attendance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(r),
          })
        )
      );
      return true;
    } catch {
      return false;
    }
  }

  async toggleAttendance(studentId: string, status: 'present' | 'absent' | 'late', dateStr?: string, checkInTime?: string): Promise<boolean> {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    const nowTime = checkInTime || (status !== 'absent' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined);
    return this.markAttendance([{ student_id: studentId, date: targetDate, status, check_in_time: nowTime }]);
  }

  // ── Daily Logs ──────────────────────────────────────────────────────────
  async getDailyLogs(dateStr?: string): Promise<DailyLog[]> {
    try {
      const url = dateStr ? `/api/daily-logs?date=${encodeURIComponent(dateStr)}` : '/api/daily-logs';
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((dl: any) => ({
        id: dl.id,
        student: dl.student ? this.mapStudent(dl.student) : ({ id: dl.student_id } as Student),
        date: dl.date,
        breakfast_status: dl.breakfast_status,
        lunch_status: dl.lunch_status,
        mood: dl.mood,
        activities: dl.activities || [],
        notes: dl.notes,
        created_at: dl.created_at,
        updated_at: dl.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async getDailyLogForStudent(studentId: string, dateStr?: string): Promise<DailyLog | null> {
    const logs = await this.getDailyLogs(dateStr);
    return logs.find((l) => l.student?.id === studentId || (l as any).student_id === studentId) || null;
  }

  async saveDailyLog(logData: {
    student_id: string;
    date: string;
    breakfast_status?: string;
    lunch_status?: string;
    mood?: string;
    activities?: string[];
    notes?: string;
  }): Promise<boolean> {
    try {
      const res = await fetch('/api/daily-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async addDailyLog(logData: any): Promise<boolean> {
    const date = logData.date || new Date().toISOString().split('T')[0];
    return this.saveDailyLog({
      student_id: logData.student_id,
      date,
      breakfast_status: logData.breakfast_status || logData.meal_status,
      lunch_status: logData.lunch_status,
      mood: logData.mood,
      activities: logData.activities || (logData.activity_details ? [logData.activity_details] : []),
      notes: logData.notes || (logData.nap_time ? `Nap: ${logData.nap_time}. ${logData.notes || ''}` : logData.notes),
    });
  }

  // ── Invoices & Payments ──────────────────────────────────────────────────
  async getInvoices(): Promise<Invoice[]> {
    try {
      const res = await fetch('/api/invoices');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((i: any) => ({
        id: i.id,
        invoice_number: i.invoice_number,
        student_id: i.student_id,
        student: i.student ? this.mapStudent(i.student) : ({ id: i.student_id } as Student),
        parent: i.parent ? (this.mapProfile(i.parent) as ParentUser) : null,
        title: i.title,
        amount: Number(i.amount),
        due_date: i.due_date,
        status: i.status,
        paid_at: i.paid_at,
        created_at: i.created_at,
        updated_at: i.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async createInvoice(invData: {
    student_id: string;
    parent_id?: string;
    title: string;
    amount: number;
    due_date: string;
    status?: string;
  }): Promise<Invoice | null> {
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  async addInvoice(invData: {
    student_id: string;
    parent_id?: string;
    title: string;
    amount: number;
    due_date: string;
    status?: string;
  }): Promise<Invoice | null> {
    return this.createInvoice(invData);
  }

  async updateInvoiceStatus(id: string, status: 'paid' | 'pending' | 'overdue'): Promise<boolean> {
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async markInvoicePaid(id: string): Promise<boolean> {
    return this.updateInvoiceStatus(id, 'paid');
  }

  async updateInvoice(id: string, invData: Partial<Invoice>): Promise<boolean> {
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteInvoice(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  async autoGenerateMonthlyInvoices(feeAmount: number = 15000, month?: string, classId?: string | null): Promise<{
    generatedCount: number;
    skippedCount: number;
    monthName: string;
    totalActiveStudents: number;
  } | null> {
    try {
      const res = await fetch('/api/invoices/auto-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feeAmount, month, class_id: classId }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  // ── Expenses ────────────────────────────────────────────────────────────
  async getExpenses(): Promise<Expense[]> {
    try {
      const res = await fetch('/api/expenses');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((e: any) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        amount: Number(e.amount),
        date: e.date,
        description: e.description,
        receipt_url: e.receipt_url,
        receipt_urls: e.receipt_urls || [],
        created_at: e.created_at,
        updated_at: e.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async addExpense(expData: {
    title: string;
    category: string;
    amount: number;
    date?: string;
    description?: string;
    receipt_url?: string;
    receipt_urls?: string[];
    event_id?: string | null;
  }): Promise<Expense | null> {
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  async updateExpense(id: string, expData: Partial<Expense>): Promise<boolean> {
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteExpense(id: string): Promise<boolean> {
    try {
      const expenses = await this.getExpenses();
      const exp = expenses.find((e) => e.id === id);
      if (exp) {
        if (exp.receipt_url) await this.deleteFileFromStorage(exp.receipt_url);
        if (exp.receipt_urls) {
          for (const url of exp.receipt_urls) {
            await this.deleteFileFromStorage(url);
          }
        }
      }

      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Events ──────────────────────────────────────────────────────────────
  async getEvents(): Promise<Event[]> {
    try {
      const res = await fetch('/api/events');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((e: any) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        description: e.description,
        budget: Number(e.budget || 0),
        target_contribution: Number(e.target_contribution || 0),
        total_collected: Number(e.total_collected || 0),
        total_expenses: Number(e.total_expenses || 0),
        status: e.status,
        surplus_transferred: e.surplus_transferred,
        surplus_amount: Number(e.surplus_amount || 0),
        created_at: e.created_at,
        updated_at: e.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async addEvent(eventData: {
    title: string;
    date: string;
    description?: string;
    budget: number;
    target_contribution: number;
  }): Promise<Event | null> {
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  async updateEvent(id: string, eventData: Partial<Event>): Promise<boolean> {
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async transferEventSurplus(eventId: string, surplusAmount: number): Promise<boolean> {
    return this.updateEvent(eventId, {
      surplus_transferred: true,
      surplus_amount: surplusAmount,
    });
  }

  async deleteEvent(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Event Contributions & General Income Stubs ───────────────────────────
  async getEventContributions(): Promise<EventContribution[]> {
    return [];
  }

  async addEventContribution(data: any): Promise<boolean> {
    try {
      const events = await this.getEvents();
      const event = events.find((e) => e.id === data.event_id);
      if (event) {
        const newTotal = (Number(event.total_collected) || 0) + Number(data.amount);
        await this.updateEvent(event.id, { total_collected: newTotal });
      }
      return true;
    } catch {
      return false;
    }
  }

  async getGeneralIncomes(): Promise<GeneralIncome[]> {
    return [];
  }

  async addGeneralIncome(data: any): Promise<boolean> {
    return true;
  }

  async updateGeneralIncome(id: string, data: any): Promise<boolean> {
    return true;
  }

  async deleteGeneralIncome(id: string): Promise<boolean> {
    return true;
  }

  // ── SMS Notifications ───────────────────────────────────────────────────
  async getSMSNotifications(): Promise<SMSNotification[]> {
    try {
      const res = await fetch('/api/sms-notifications');
      if (!res.ok) return [];
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  }

  async sendSMS(arg1: any, arg2?: any, arg3?: any): Promise<boolean> {
    let recipient_group = 'all';
    let count = 1;
    let message = '';

    if (typeof arg1 === 'object' && arg1 !== null) {
      recipient_group = arg1.recipient_group || 'all';
      count = arg1.count || 1;
      message = arg1.message || '';
    } else {
      recipient_group = String(arg1 || 'all');
      count = typeof arg2 === 'number' ? arg2 : 1;
      message = String(arg3 || arg2 || '');
    }

    try {
      const res = await fetch('/api/sms-notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_group,
          message,
          sent_count: count,
          status: 'delivered',
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Announcements ───────────────────────────────────────────────────────
  async getAnnouncements(): Promise<Announcement[]> {
    try {
      const res = await fetch('/api/announcements');
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((a: any) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        content: a.content,
        target_audience: a.target_audience,
        target_batch_id: a.target_batch_id,
        target_class_id: a.target_class_id,
        target_batch: a.target_batch,
        target_class: a.target_class,
        author: a.author ? this.mapProfile(a.author) : null,
        created_at: a.created_at,
        updated_at: a.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async addAnnouncement(data: {
    title: string;
    category?: string;
    content: string;
    target_audience?: string;
    target_batch_id?: string | null;
    target_class_id?: string | null;
    author_id?: string;
    author?: any;
  }): Promise<Announcement | null> {
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  async updateAnnouncement(id: string, data: Partial<Announcement>): Promise<boolean> {
    try {
      const res = await fetch(`/api/announcements/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteAnnouncement(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/announcements/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Messages ────────────────────────────────────────────────────────────
  async getMessages(userId?: string): Promise<Message[]> {
    try {
      const url = userId ? `/api/messages?userId=${encodeURIComponent(userId)}` : '/api/messages';
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []).map((m: any) => ({
        id: m.id,
        sender: m.sender ? this.mapProfile(m.sender) : null,
        receiver: m.receiver ? this.mapProfile(m.receiver) : null,
        content: m.content,
        created_at: m.created_at,
        is_read: m.is_read,
        updated_at: m.updated_at,
      }));
    } catch {
      return [];
    }
  }

  async sendMessage(sender: any, receiver: any, content: string, attachmentUrl?: string | null): Promise<Message | null> {
    const sender_id = typeof sender === 'string' ? sender : sender?.id;
    const receiver_id = typeof receiver === 'string' ? receiver : receiver?.id;
    const fullContent = attachmentUrl ? `${content}\n[Attachment: ${attachmentUrl}]` : content;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender_id, receiver_id, content: fullContent }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      const m = json.data;
      if (!m) return null;
      return {
        id: m.id,
        sender: m.sender?.id ? this.mapProfile(m.sender) : (typeof sender === 'object' ? sender : { id: sender_id } as any),
        receiver: m.receiver?.id ? this.mapProfile(m.receiver) : (typeof receiver === 'object' ? receiver : { id: receiver_id } as any),
        content: m.content,
        created_at: m.created_at || new Date().toISOString(),
        is_read: Boolean(m.is_read),
        updated_at: m.updated_at,
      };
    } catch {
      return null;
    }
  }

  async markMessagesAsRead(currentUserId: string, contactId: string): Promise<boolean> {
    try {
      const res = await fetch('/api/messages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentUserId, contactId }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteConversation(user1: string, user2: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/messages?user1=${encodeURIComponent(user1)}&user2=${encodeURIComponent(user2)}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // ── Admissions ──────────────────────────────────────────────────────────
  async getAdmissions(): Promise<AdmissionApplication[]> {
    try {
      const res = await fetch('/api/admissions');
      if (!res.ok) return [];
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  }

  async createAdmission(data: {
    child_name: string;
    child_birthday: string;
    parent_name: string;
    parent_email?: string;
    parent_phone: string;
    program_interested?: string;
    notes?: string;
  }): Promise<AdmissionApplication | null> {
    try {
      const res = await fetch('/api/admissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  async addAdmission(data: {
    child_name: string;
    child_birthday: string;
    parent_name: string;
    parent_email?: string;
    parent_phone: string;
    program_interested?: string;
    notes?: string;
  }): Promise<AdmissionApplication | null> {
    return this.createAdmission(data);
  }

  async updateAdmissionStatus(id: string, status: 'pending' | 'approved' | 'rejected', notes?: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/admissions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async deleteAdmission(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/admissions/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const dataService = new DataService();