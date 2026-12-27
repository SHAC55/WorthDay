
const TaskFilters = ({
  search,
  setSearch,
  status,
  setStatus,
  priority,
  setPriority,
}) => {
  const statusOptions = [
    { label: "Active", value: "ACTIVE" },
    { label: "All", value: "ALL" },
    { label: "Completed", value: "COMPLETED" },
  ];

  return (
    <div className="space-y-3">
      {/* Search and priority */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <svg
            viewBox="0 0 24 24"
            className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929188]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m16 16 4 4" />
          </svg>

          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#EAE8DF] bg-white py-2.5 pl-10 pr-4 text-sm text-[#252821] outline-none transition placeholder:text-[#A09F96] focus:border-[#C9BE72] focus:ring-2 focus:ring-[#F4EABF]/50"
          />
        </div>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="rounded-xl border border-[#EAE8DF] bg-white px-4 py-2.5 text-sm text-[#55564F] outline-none transition focus:border-[#C9BE72] sm:w-44"
        >
          <option value="ALL">All Priorities</option>
          <option value="LOW">Low Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="HIGH">High Priority</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {/* Status tabs */}
      <div className="inline-flex w-full items-center gap-1 rounded-xl border border-[#EAE8DF] bg-[#F4F2EB] p-1 sm:w-auto">
        {statusOptions.map((option) => {
          const isActive = status === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatus(option.value)}
              className={`flex-1 rounded-lg px-5 py-2 text-xs font-semibold transition sm:flex-none ${
                isActive
                  ? "bg-white text-[#252821] shadow-sm"
                  : "text-[#85857B] hover:text-[#252821]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TaskFilters;
