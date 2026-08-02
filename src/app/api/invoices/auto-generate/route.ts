import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const customMonth = body.month; // e.g. "August 2026"
    const feeAmount = Number(body.feeAmount || 15000);
    const classId = body.class_id || null;

    const now = new Date();
    const monthName = customMonth || `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`;
    const invoiceTitle = `${monthName} Monthly Tuition Fee`;
    const dueDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    // Build SQL query filtering by active students and optional class_id
    let sql = `
      SELECT 
        s.id AS student_id,
        s.name AS student_name,
        s.parent_name,
        s.parent_phone,
        s.parent_nic,
        p.id AS parent_id
      FROM public.students s
      LEFT JOIN public.profiles p ON (
        (s.parent_phone IS NOT NULL AND s.parent_phone = p.phone)
        OR (s.parent_nic IS NOT NULL AND s.parent_nic = p.nic_no)
      )
      WHERE s.status = 'active'
    `;
    const params: any[] = [];

    if (classId) {
      params.push(classId);
      sql += ` AND s.classroom_id = $${params.length}::uuid`;
    }

    const studentRes = await query(sql, params);
    const students = studentRes.rows;
    let generatedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < students.length; i++) {
      const stu = students[i];

      // Check if monthly invoice already exists for this student in this month
      const checkRes = await query(
        `SELECT id FROM public.invoices 
         WHERE student_id = $1::uuid AND title = $2 LIMIT 1;`,
        [stu.student_id, invoiceTitle]
      );

      if (checkRes.rows.length > 0) {
        skippedCount++;
        continue;
      }

      const invNum = `INV-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}-${(i + 1).toString().padStart(3, '0')}`;

      await query(
        `INSERT INTO public.invoices (invoice_number, student_id, parent_id, title, amount, due_date, status)
         VALUES ($1, $2::uuid, $3::uuid, $4, $5, $6, 'pending');`,
        [invNum, stu.student_id, stu.parent_id || null, invoiceTitle, feeAmount, dueDate]
      );

      // Create notification log entry for parent
      await query(
        `INSERT INTO public.activity_logs (action, entity_type, entity_id, description)
         VALUES ($1, 'invoice', $2, $3);`,
        [
          `Monthly Invoice Generated: ${invNum}`,
          stu.student_id,
          `Monthly tuition fee invoice "${invoiceTitle}" (LKR ${feeAmount}) issued for ${stu.student_name}. Due: ${dueDate}.`,
        ]
      );

      generatedCount++;
    }

    return NextResponse.json({
      success: true,
      data: {
        monthName,
        feeAmount,
        generatedCount,
        skippedCount,
        totalActiveStudents: students.length,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/invoices/auto-generate Error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
