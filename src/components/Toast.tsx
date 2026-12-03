export default function Toast({ message }: { message: string | null }) {
  if (message === null) return null
  return (
    <div className="toast" data-testid="toast" role="status">
      {message}
    </div>
  )
}
