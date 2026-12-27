
const TaskSummary = ({ tasks = [] }) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const total = tasks.length;
  const completed = tasks.filter(
    (task) => task.status === "COMPLETED"
  ).length;

  const pending = tasks.filter(
    (task) => task.status !== "COMPLETED"
  ).length;

  const overdue = tasks.filter((task) => {
    if (!task.dueDate || task.status === "COMPLETED") return false;

    const dueDate = new Date(task.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    return dueDate < today;
  }).length;

  const stats = [
    { label: "Total Tasks", value: total },
    { label: "Completed", value: completed },
    { label: "Pending", value: pending },
    { label: "Overdue", value: overdue },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl border border-gray-200 bg-white p-5"
        >
          <p className="text-sm text-gray-500">{stat.label}</p>
          <h3 className="mt-2 text-2xl font-semibold text-gray-900">
            {stat.value}
          </h3>
        </div>
      ))}
    </div>
  );
};

export default TaskSummary;
