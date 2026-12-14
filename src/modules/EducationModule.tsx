import React, { useEffect, useState } from 'react';
import {
  Users,
  IndianRupee,
  CalendarCheck,
  Award,
  Plus,
  Share2,
  Printer,
  CheckCircle2,
  Edit3,
  Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Student, Tenant } from '../lib/types';


interface Props {
  tenant: Tenant;
}

export default function EducationModule({ tenant }: Props) {
  const [subTab, setSubTab] = useState<
    'students' | 'fees' | 'attendance' | 'marks'
  >('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [marks, setMarks] = useState<any[]>([]);

  const [editingStudent, setEditingStudent] = useState<Partial<Student> | null>(
    null
  );
  const [feeModalStudent, setFeeModalStudent] = useState<Student | null>(null);
  const [termName, setTermName] = useState('Term 1 / Semester Fee');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMode, setPayMode] = useState<'UPI' | 'CASH' | 'BANK'>('UPI');
  const [lastReceipt, setLastReceipt] = useState<any | null>(null);

  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMap, setAttMap] = useState<
    Record<string, 'PRESENT' | 'ABSENT' | 'LATE'>
  >({});
  const [attSavedMsg, setAttSavedMsg] = useState('');

  const [markStudentId, setMarkStudentId] = useState('');
  const [examName, setExamName] = useState('Mid-Term 1');
  const [subject, setSubject] = useState('Mathematics');
  const [marksObtained, setMarksObtained] = useState<number>(85);
  const [maxMarks, setMaxMarks] = useState<number>(100);

  useEffect(() => {
    loadAll();
  }, [tenant.id]);

  async function loadAll() {
    const [stuRes, recRes, markRes] = await Promise.all([
      supabase
        .from('erp_students')
        .select('*')
        .eq('tenant_id', tenant.id)
        .order('roll_no'),
      supabase
        .from('erp_fee_receipts')
        .select(
          '*, erp_students(full_name, roll_no, class_or_course, parent_phone)'
        )
        .eq('tenant_id', tenant.id)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('erp_marks')
        .select('*, erp_students(full_name, roll_no, class_or_course)')
        .eq('tenant_id', tenant.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ]);
    if (stuRes.data) {
      setStudents(stuRes.data);
      if (stuRes.data.length > 0 && !markStudentId)
        setMarkStudentId(stuRes.data[0].id);
      const initialAtt: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
      stuRes.data.forEach((s) => (initialAtt[s.id] = 'PRESENT'));
      setAttMap(initialAtt);
    }
    if (recRes.data) setReceipts(recRes.data);
    if (markRes.data) setMarks(markRes.data);
  }

  async function saveStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent?.full_name || !editingStudent?.roll_no) return;
    if (editingStudent.id) {
      await supabase
        .from('erp_students')
        .update({
          roll_no: editingStudent.roll_no,
          full_name: editingStudent.full_name,
          class_or_course: editingStudent.class_or_course || 'General',
          parent_phone: editingStudent.parent_phone || '',
          total_fee: Number(editingStudent.total_fee || 0),
          is_sample: false,
        })
        .eq('id', editingStudent.id);
    } else {
      await supabase.from('erp_students').insert({
        tenant_id: tenant.id,
        roll_no: editingStudent.roll_no,
        full_name: editingStudent.full_name,
        class_or_course: editingStudent.class_or_course || 'General',
        parent_phone: editingStudent.parent_phone || '',
        total_fee: Number(editingStudent.total_fee || 0),
        paid_fee: 0,
        is_sample: false,
      });
    }
    setEditingStudent(null);
    loadAll();
  }

  async function deleteStudent(id: string) {
    await supabase.from('erp_students').delete().eq('id', id);
    loadAll();
  }

  async function collectFee(e: React.FormEvent) {
    e.preventDefault();
    if (!feeModalStudent || payAmount <= 0) return;
    const receiptNo = `FEE-${Date.now().toString().slice(-6)}`;
    const { data: rec } = await supabase
      .from('erp_fee_receipts')
      .insert({
        tenant_id: tenant.id,
        student_id: feeModalStudent.id,
        receipt_no: receiptNo,
        term_name: termName,
        amount_paid: payAmount,
        payment_mode: payMode,
        is_sample: false,
      })
      .select()
      .single();

    const newPaid = Number(feeModalStudent.paid_fee) + Number(payAmount);
    await supabase
      .from('erp_students')
      .update({ paid_fee: newPaid })
      .eq('id', feeModalStudent.id);

    if (rec) {
      setLastReceipt({
        ...rec,
        student: { ...feeModalStudent, paid_fee: newPaid },
      });
    }
    setFeeModalStudent(null);
    setPayAmount(0);
    loadAll();
  }

  function sendFeeWhatsApp(rec: any) {
    const stu = rec.student || rec.erp_students;
    const text = `*${tenant.name}*\nFee Receipt: ${rec.receipt_no}\nStudent: ${stu?.full_name} (${stu?.roll_no})\nClass/Course: ${stu?.class_or_course}\nTerm: ${rec.term_name}\n*Amount Paid: Rs.${rec.amount_paid}* (${rec.payment_mode})\n\n${tenant.receipt_footer}`;
    const phone = stu?.parent_phone
      ? `91${stu.parent_phone.replace(/\D/g, '').slice(-10)}`
      : '';
    window.open(
      `https://wa.me{phone}?text=${encodeURIComponent(text)}`,
      '_blank'
    );
  }

  async function saveAttendance() {
    const rows = students.map((s) => ({
      tenant_id: tenant.id,
      student_id: s.id,
      att_date: attDate,
      status: attMap[s.id] || 'PRESENT',
    }));
    await supabase
      .from('erp_attendance')
      .upsert(rows, { onConflict: 'student_id,att_date' });
    setAttSavedMsg(`Attendance saved for ${attDate}`);
    setTimeout(() => setAttSavedMsg(''), 3000);
  }

  async function saveMarks(e: React.FormEvent) {
    e.preventDefault();
    if (!markStudentId) return;
    await supabase.from('erp_marks').insert({
      tenant_id: tenant.id,
      student_id: markStudentId,
      exam_name: examName,
      subject,
      marks_obtained: marksObtained,
      max_marks: maxMarks,
    });
    loadAll();
  }
  const totalFeeExpected = students.reduce(
    (s, st) => s + Number(st.total_fee),
    0
  );
  const totalFeeCollected = students.reduce(
    (s, st) => s + Number(st.paid_fee),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
        <button
          onClick={() => setSubTab('students')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'students'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" /> Students & Admissions ({students.length}
          )
        </button>
        <button
          onClick={() => setSubTab('fees')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'fees'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <IndianRupee className="w-4 h-4" /> Fee Ledger & Receipts (
          {receipts.length})
        </button>
        <button
          onClick={() => setSubTab('attendance')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'attendance'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CalendarCheck className="w-4 h-4" /> Daily Attendance
        </button>
        <button
          onClick={() => setSubTab('marks')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm ${
            subTab === 'marks'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Award className="w-4 h-4" /> Exam Marks ({marks.length})
        </button>
      </div>

      {subTab === 'students' && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="font-bold text-slate-800">
              Student Directory (Edit or Replace Sample Records)
            </h3>
            <button
              onClick={() =>
                setEditingStudent({
                  roll_no: '',
                  full_name: '',
                  class_or_course: 'Class 10 - A',
                  parent_phone: '',
                  total_fee: 30000,
                })
              }
              className="bg-indigo-600 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Admission
            </button>
          </div>

          {editingStudent && (
            <form
              onSubmit={saveStudent}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-indigo-50 p-3 rounded-xl"
            >
              <input
                required
                placeholder="Roll / Hall Ticket No"
                value={editingStudent.roll_no || ''}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    roll_no: e.target.value,
                  })
                }
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                required
                placeholder="Student Full Name"
                value={editingStudent.full_name || ''}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    full_name: e.target.value,
                  })
                }
                className="sm:col-span-2 border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                required
                placeholder="Class / Course (e.g. B.Sc 1st Yr)"
                value={editingStudent.class_or_course || ''}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    class_or_course: e.target.value,
                  })
                }
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <input
                required
                placeholder="Parent WhatsApp"
                value={editingStudent.parent_phone || ''}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    parent_phone: e.target.value,
                  })
                }
                className="border rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <div className="flex gap-1">
                <input
                  required
                  type="number"
                  placeholder="Annual Fee"
                  value={editingStudent.total_fee ?? ''}
                  onChange={(e) =>
                    setEditingStudent({
                      ...editingStudent,
                      total_fee: Number(e.target.value),
                    })
                  }
                  className="w-24 border rounded-lg px-2 py-1.5 text-sm bg-white"
                />
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 text-white rounded-lg text-sm font-semibold"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="divide-y border rounded-xl overflow-hidden">
            {students.map((st) => {
              const due = Math.max(
                0,
                Number(st.total_fee) - Number(st.paid_fee)
              );
              return (
                <div
                  key={st.id}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-slate-50"
                >
                  <div>
                    <div className="font-bold text-slate-800">
                      {st.roll_no} • {st.full_name}
                      {st.is_sample && (
                        <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                          Sample
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {st.class_or_course} • Parent: {st.parent_phone}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs">
                      <div className="text-emerald-700 font-semibold">
                        Paid: Rs.{st.paid_fee}
                      </div>
                      <div
                        className={
                          due > 0 ? 'text-red-600 font-bold' : 'text-slate-400'
                        }
                      >
                        Due: Rs.{due}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setFeeModalStudent(st);
                        setPayAmount(due > 0 ? due : 5000);
                      }}
                      className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Collect Fee
                    </button>
                    <button
                      onClick={() => setEditingStudent(st)}
                      className="text-blue-600"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteStudent(st.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {subTab === 'fees' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border">
              <div className="text-xs text-slate-500 font-semibold uppercase">
                Total Annual Fee
              </div>
              <div className="text-2xl font-bold mt-1">
                Rs.{totalFeeExpected.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <div className="text-xs text-slate-500 font-semibold uppercase">
                Total Collected
              </div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">
                Rs.{totalFeeCollected.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-xl border">
              <div className="text-xs text-slate-500 font-semibold uppercase">
                Pending Fee Balance
              </div>
              <div className="text-2xl font-bold text-red-600 mt-1">
                Rs.
                {Math.max(
                  0,
                  totalFeeExpected - totalFeeCollected
                ).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border divide-y">
            {receipts.map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-bold">{rec.receipt_no}</span> •{' '}
                  {rec.erp_students?.full_name} ({rec.erp_students?.roll_no})
                  <div className="text-xs text-slate-500">
                    {rec.term_name} • Mode: {rec.payment_mode}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-700">
                    Rs.{rec.amount_paid}
                  </span>
                  <button
                    onClick={() => sendFeeWhatsApp(rec)}
                    className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'attendance' && (
        <div className="bg-white p-4 rounded-xl border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">Date:</span>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="border rounded-lg px-3 py-1.5 text-sm"
              />
            </div>
            <button
              onClick={saveAttendance}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Save Daily Attendance
            </button>
          </div>
          {attSavedMsg && (
            <div className="text-sm text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
              {attSavedMsg}
            </div>
          )}
          <div className="divide-y border rounded-xl">
            {students.map((st) => (
              <div
                key={st.id}
                className="p-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-semibold">{st.roll_no}</span> •{' '}
                  {st.full_name} ({st.class_or_course})
                </div>
                <div className="flex gap-1.5">
                  {(['PRESENT', 'ABSENT', 'LATE'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setAttMap({ ...attMap, [st.id]: status })}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                        attMap[st.id] === status
                          ? status === 'PRESENT'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : status === 'ABSENT'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-slate-600'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'marks' && (
        <div className="bg-white p-4 rounded-xl border space-y-4">
          <h3 className="font-bold text-slate-800">
            Enter Exam / Semester Marks
          </h3>
          <form
            onSubmit={saveMarks}
            className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border"
          >
            <select
              value={markStudentId}
              onChange={(e) => setMarkStudentId(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.roll_no} - {s.full_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Exam (e.g. Sem 1)"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm bg-white"
            />
            <input
              required
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm bg-white"
            />
            <div className="flex gap-1">
              <input
                required
                type="number"
                placeholder="Marks"
                value={marksObtained}
                onChange={(e) => setMarksObtained(Number(e.target.value))}
                className="w-1/2 border rounded-lg px-2 py-1.5 text-sm bg-white"
              />
              <input
                required
                type="number"
                placeholder="Max"
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="w-1/2 border rounded-lg px-2 py-1.5 text-sm bg-white"
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 text-white rounded-lg text-sm font-semibold"
            >
              Add Marks
            </button>
          </form>

          <div className="divide-y border rounded-xl">
            {marks.map((m) => (
              <div key={m.id} className="p-3 flex justify-between text-sm">
                <div>
                  <span className="font-semibold">
                    {m.erp_students?.full_name}
                  </span>{' '}
                  ({m.exam_name} • {m.subject})
                </div>
                <div className="font-bold text-indigo-700">
                  {m.marks_obtained} / {m.max_marks}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {feeModalStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={collectFee}
            className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl"
          >
            <h4 className="font-bold text-slate-900">
              Collect Fee: {feeModalStudent.full_name}
            </h4>
            <input
              required
              value={termName}
              onChange={(e) => setTermName(e.target.value)}
              placeholder="Term / Semester Name"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              placeholder="Amount Paid (Rs)"
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={payMode}
              onChange={(e) => setPayMode(e.target.value as any)}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="CASH">CASH</option>
              <option value="BANK">BANK / CHEQUE</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFeeModalStudent(null)}
                className="flex-1 border py-2 rounded-xl text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-sm font-semibold"
              >
                Save & Generate Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {lastReceipt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <CheckCircle2 className="w-5 h-5" /> Fee Receipt Generated
              </span>
              <button
                onClick={() => setLastReceipt(null)}
                className="text-slate-400 text-sm"
              >
                Close
              </button>
            </div>
            <div className="text-xs font-mono space-y-1.5 border p-3 rounded-lg bg-slate-50">
              <div className="text-center font-bold text-sm">{tenant.name}</div>
              <div>Receipt No: {lastReceipt.receipt_no}</div>
              <div>Student: {lastReceipt.student?.full_name}</div>
              <div>Roll No: {lastReceipt.student?.roll_no}</div>
              <div>Term: {lastReceipt.term_name}</div>
              <div className="font-bold text-sm pt-1 border-t">
                Amount Paid: Rs.{lastReceipt.amount_paid}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 bg-slate-900 text-white py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                onClick={() => sendFeeWhatsApp(lastReceipt)}
                className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" /> WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
