const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://buddhika:Bsj%40%282026%29@localhost:5432/prathibha_pms?sslmode=disable';

async function initDb() {
  console.log('Connecting to PostgreSQL database:', connectionString);
  const client = new Client({ connectionString });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL successfully!');

    // Enable UUID extension
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');

    // 1. PROFILES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT,
        full_name TEXT NOT NULL,
        phone TEXT,
        avatar_url TEXT,
        role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'teacher', 'parent')),
        title TEXT,
        nic_no TEXT,
        epf_etf_no TEXT,
        qualifications TEXT,
        address TEXT,
        language_preference TEXT DEFAULT 'English',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;`);

    // 2. BATCHES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.batches (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        start_date TEXT,
        end_date TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 3. CLASSES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.classes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        max_capacity INT DEFAULT 20,
        enrolled_count INT DEFAULT 0,
        teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
        batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 4. STUDENTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.students (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        birthday TEXT,
        gender TEXT,
        classroom_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
        parent_name TEXT,
        parent_phone TEXT,
        parent_nic TEXT,
        address TEXT,
        avatar TEXT,
        documents JSONB DEFAULT '[]'::jsonb,
        notes TEXT,
        status TEXT DEFAULT 'active' CHECK (status IN ('active', 'graduated', 'inactive')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`ALTER TABLE public.students ADD COLUMN IF NOT EXISTS parent_name TEXT;`);

    // 5. ATTENDANCE
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.attendance (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late')),
        check_in_time TEXT,
        check_out_time TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT attendance_student_date_unique UNIQUE (student_id, date)
      );
    `);

    // 6. DAILY LOGS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.daily_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        breakfast_status TEXT CHECK (breakfast_status IN ('eaten', 'some', 'not_eaten', 'no_meal')),
        lunch_status TEXT CHECK (lunch_status IN ('eaten', 'some', 'not_eaten', 'no_meal')),
        mood TEXT CHECK (mood IN ('happy', 'playful', 'calm', 'tired', 'fussy')),
        activities JSONB DEFAULT '[]'::jsonb,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT daily_logs_student_date_unique UNIQUE (student_id, date)
      );
    `);

    // 7. INVOICES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.invoices (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        invoice_number TEXT NOT NULL UNIQUE,
        student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
        parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
        due_date TEXT,
        status TEXT DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue')),
        paid_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 8. EXPENSES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.expenses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
        date TEXT,
        description TEXT,
        receipt_url TEXT,
        receipt_urls JSONB DEFAULT '[]'::jsonb,
        event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL;`);

    // 9. EVENTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        date TEXT,
        category TEXT,
        description TEXT,
        budget NUMERIC(10, 2) DEFAULT 0,
        target_contribution NUMERIC(10, 2) DEFAULT 0,
        total_collected NUMERIC(10, 2) DEFAULT 0,
        total_expenses NUMERIC(10, 2) DEFAULT 0,
        status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed', 'cancelled')),
        surplus_transferred BOOLEAN DEFAULT FALSE,
        surplus_amount NUMERIC(10, 2) DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 10. SMS NOTIFICATIONS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.sms_notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        recipient_group TEXT NOT NULL,
        message TEXT NOT NULL,
        sent_count INT DEFAULT 0,
        status TEXT DEFAULT 'delivered' CHECK (status IN ('delivered', 'failed', 'pending')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 11. ANNOUNCEMENTS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.announcements (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title TEXT NOT NULL,
        category TEXT,
        content TEXT NOT NULL,
        target_audience TEXT DEFAULT 'all',
        target_batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
        target_class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
        author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS target_batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL;`);
    await client.query(`ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS target_class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL;`);

    // 12. MESSAGES
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
        receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        deleted_by_users TEXT[] DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    await client.query(`ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS deleted_by_users TEXT[] DEFAULT '{}';`);

    // 13. ADMISSIONS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.admissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        child_name TEXT NOT NULL,
        child_birthday TEXT,
        parent_name TEXT NOT NULL,
        parent_email TEXT,
        parent_phone TEXT NOT NULL,
        program_interested TEXT,
        status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 14. ACTIVITY LOGS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.activity_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT,
        entity_id TEXT,
        description TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 15. SCHOOL SETTINGS
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.school_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        school_name TEXT NOT NULL,
        address TEXT,
        phone TEXT,
        email TEXT,
        principal_name TEXT,
        registration_number TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    console.log('All database tables created or verified.');

    // Seed default admin account ONLY IF profiles table is completely empty
    const profilesCheck = await client.query('SELECT id FROM public.profiles LIMIT 1;');
    if (profilesCheck.rows.length === 0) {
      const defaultPassword = 'Password123!';
      const passwordHash = await bcrypt.hash(defaultPassword, 10);

      await client.query(
        `INSERT INTO public.profiles (email, password_hash, full_name, role, title, phone)
         VALUES ($1, $2, $3, $4, $5, '+94 77 123 4567');`,
        ['admin@prathibha.lk', passwordHash, 'School Administrator', 'admin', 'Principal']
      );
      console.log('Seeded initial admin account (admin@prathibha.lk / Password123!).');
    } else {
      console.log('Profiles table already contains user accounts. Skipping auto-seeding.');
    }

    // Seed default school settings if empty
    const settingsCheck = await client.query('SELECT id FROM public.school_settings LIMIT 1;');
    if (settingsCheck.rows.length === 0) {
      await client.query(`
        INSERT INTO public.school_settings (school_name, address, phone, email, principal_name, registration_number)
        VALUES (
          'Prathibha Preschool & Care Center',
          'No 123, High Level Road, Maharagama, Sri Lanka',
          '+94 11 234 5678',
          'info@prathibha.lk',
          'Mrs. Prathibha Wickramasinghe',
          'REG-2024-PMS-001'
        );
      `);
      console.log('Default school settings seeded.');
    }

    console.log('Database initialization completed successfully!');
  } catch (err) {
    console.error('Error during database initialization:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

initDb();
