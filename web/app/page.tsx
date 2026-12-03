export default function ThisWeek() {
  return (
    <>
      <h1>This week</h1>
      <p className="lead">
        Everything from the last officer meeting: decisions, events, and who owns each task.
      </p>
      <div className="empty">
        Nothing yet. Once the Notion meeting notes are connected (week 2), the latest meeting shows
        up here with every task routed to its officer.
      </div>
    </>
  );
}
