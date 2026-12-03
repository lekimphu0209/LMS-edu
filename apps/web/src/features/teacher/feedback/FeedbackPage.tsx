/** Trang giáo viên: hộp thư góp ý của học sinh — danh sách + ô trả lời từng góp ý. */
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { getTeacherFeedbacks, replyFeedback, markFeedbackRead, CATEGORY_LABELS, CATEGORY_COLORS, type Feedback } from '@/data/feedback'

export default function TeacherFeedbackPage() {
  const { data: feedbacks = [], isLoading, refetch } = useQuery<Feedback[]>({
    queryKey: ['teacher-feedbacks'],
    queryFn: getTeacherFeedbacks,
  })
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({})
  // id góp ý đang ở chế độ chỉnh sửa phản hồi đã gửi — null = không sửa cái nào
  const [editingId, setEditingId] = useState<string | null>(null)
  const replyMutation = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => replyFeedback(id, text),
    onSuccess: () => {
      setReplyTexts({})
      setEditingId(null)
      refetch()
    },
  })

  /** Vào chế độ sửa phản hồi đã gửi — prefill textarea bằng nội dung reply hiện tại. */
  const startEditReply = (fb: Feedback) => {
    setEditingId(fb.id)
    setReplyTexts({ ...replyTexts, [fb.id]: fb.reply?.text ?? '' })
  }

  /** Thoát chế độ sửa — xóa nội dung đang nhập dở của góp ý đó. */
  const cancelEditReply = (id: string) => {
    setEditingId(null)
    setReplyTexts({ ...replyTexts, [id]: '' })
  }
  const markReadMutation = useMutation({
    mutationFn: (id: string) => markFeedbackRead(id, true),
    onSuccess: () => refetch(),
  })

  if (isLoading) {
    return <div className="page-container" style={{ paddingTop: 16 }}>Đang tải danh sách góp ý...</div>
  }

  return (
    <div className="page-container" style={{ paddingTop: 16, paddingBottom: 40 }}>
      <h1 className="page-title" style={{ marginBottom: 8 }}>Góp ý từ học sinh</h1>
      <p style={{ color: '#6B7280', fontSize: 14, marginBottom: 18 }}>
        {feedbacks.filter(f => !f.isRead).length} chưa đọc · {feedbacks.filter(f => !f.replied).length} góp ý chưa phản hồi
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {feedbacks.map((fb) => (
          <div key={fb.id} className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#2563EB', color: 'white', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {fb.student.charAt(0)}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{fb.student}</div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>{fb.class} · {fb.date}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {!fb.isRead && <span className="badge-warning">Chưa đọc</span>}
                <span className={fb.replied ? 'badge-success' : 'badge-warning'}>
                  {fb.replied ? 'Đã phản hồi' : 'Chưa phản hồi'}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: CATEGORY_COLORS[fb.category].bg, color: CATEGORY_COLORS[fb.category].color }}>
                {CATEGORY_LABELS[fb.category]}
              </span>
              <span style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{fb.title}</span>
            </div>
            <p style={{ fontSize: 14, color: '#374151', background: '#F9FAFB', padding: '12px 16px', borderRadius: 8, margin: 0 }}>{fb.message}</p>
            {fb.replied && fb.reply && editingId !== fb.id && (
              <div style={{ marginTop: 12, padding: '12px 16px', background: '#F0FDF4', borderRadius: 8, borderLeft: '3px solid #22C55E' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <div style={{ fontSize: 12, color: '#16A34A', fontWeight: 600 }}>Phản hồi của bạn · {fb.reply.date}</div>
                  <button
                    onClick={() => startEditReply(fb)}
                    style={{ padding: '3px 10px', fontSize: 11.5, fontWeight: 600, color: '#2563EB', background: '#EFF6FF', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                  >
                    Chỉnh sửa
                  </button>
                </div>
                <div style={{ fontSize: 13, color: '#374151' }}>{fb.reply.text}</div>
              </div>
            )}
            {!fb.isRead && (
              <button
                className="btn-secondary"
                style={{ marginTop: 10, padding: '6px 14px', fontSize: 13 }}
                disabled={markReadMutation.isPending}
                onClick={() => markReadMutation.mutate(fb.id)}
              >
                Đánh dấu đã đọc
              </button>
            )}
            {/* Ô nhập hiện khi: chưa phản hồi, hoặc đang chỉnh sửa phản hồi đã gửi */}
            {(!fb.replied || editingId === fb.id) && (
              <div style={{ marginTop: 12 }}>
                {editingId === fb.id && (
                  <div style={{ fontSize: 12, color: '#2563EB', fontWeight: 600, marginBottom: 6 }}>Đang chỉnh sửa phản hồi</div>
                )}
                <textarea
                  className="input-field"
                  rows={2}
                  placeholder="Viết phản hồi..."
                  value={replyTexts[fb.id] || ''}
                  onChange={e => setReplyTexts({ ...replyTexts, [fb.id]: e.target.value })}
                  style={{ marginBottom: 8, resize: 'vertical' }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn-primary"
                    style={{ padding: '7px 16px', fontSize: 13 }}
                    disabled={!replyTexts[fb.id]?.trim() || replyMutation.isPending}
                    onClick={() => replyMutation.mutate({ id: fb.id, text: replyTexts[fb.id] })}
                  >
                    {replyMutation.isPending ? 'Đang gửi...' : editingId === fb.id ? 'Lưu chỉnh sửa' : 'Gửi phản hồi'}
                  </button>
                  {editingId === fb.id && (
                    <button
                      className="btn-secondary"
                      style={{ padding: '7px 14px', fontSize: 13 }}
                      onClick={() => cancelEditReply(fb.id)}
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
