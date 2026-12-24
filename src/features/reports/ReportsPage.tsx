import { EmptyState } from '../../shared/EmptyState'

export function ReportsPage() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>Báo cáo</h1>
      </header>
      <section className="card">
        <EmptyState icon="📊" title="Chưa đủ dữ liệu để vẽ biểu đồ" hint="Biểu đồ chi theo danh mục và theo tháng sẽ hiện ở đây" />
      </section>
    </main>
  )
}
