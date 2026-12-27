
import { useState } from "react";
import toast from "react-hot-toast";
import useTasks from "../../../hooks/useTasks.js";

const initialForm = {
  title: "",
  description: "",
  priority: "MEDIUM",
  dueDate: "",
  isRecurring: false,
  frequency: "DAILY",
  interval: 1,
  daysOfWeek: [],
  endsAt: "",
};

const weekdays = [
  { label: "Sun", value: 0 },
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
];

const getLocalDateISO = (date, endOfDay = false) => {
  if (!date) return null;

  const [year, month, day] = date.split("-").map(Number);

  const parsedDate = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);

  return parsedDate.toISOString();
};

const TaskCreateForm = ({ onClose, onSuccess }) => {
  const { createNewTask } = useTasks();

  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const toggleWeekday = (day) => {
    setForm((prev) => ({
      ...prev,
      daysOfWeek: prev.daysOfWeek.includes(day)
        ? prev.daysOfWeek.filter((value) => value !== day)
        : [...prev.daysOfWeek, day].sort((a, b) => a - b),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      toast.error("Task title is required");
      return;
    }

    if (form.isRecurring && !form.dueDate) {
      toast.error("Please select a recurrence start date");
      return;
    }

    if (
      form.isRecurring &&
      form.endsAt &&
      form.endsAt < form.dueDate
    ) {
      toast.error("End date cannot be before the start date");
      return;
    }

    if (
      form.isRecurring &&
      form.frequency === "WEEKLY" &&
      form.daysOfWeek.length === 0
    ) {
      toast.error("Select at least one weekday");
      return;
    }

    try {
      setIsSubmitting(true);

      const taskData = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        priority: form.priority,
        dueDate: form.isRecurring
          ? null
          : form.dueDate
            ? getLocalDateISO(form.dueDate)
            : null,
      };

      if (form.isRecurring) {
        const startDate = new Date(`${form.dueDate}T00:00:00`);

        taskData.isRecurring = true;

        taskData.recurrence = {
          frequency: form.frequency,
          interval: Number(form.interval),
          startsAt: getLocalDateISO(form.dueDate),
          endsAt: form.endsAt
            ? getLocalDateISO(form.endsAt, true)
            : null,
          daysOfWeek:
            form.frequency === "WEEKLY"
              ? form.daysOfWeek
              : [],
          dayOfMonth:
            form.frequency === "MONTHLY"
              ? startDate.getDate()
              : null,
          timezone: "Asia/Kolkata",
        };
      }

      await createNewTask(taskData);

      toast.success(
        form.isRecurring
          ? "Recurring task created successfully"
          : "Task created successfully"
      );

      setForm(initialForm);
      onSuccess?.();
      onClose?.();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to create task"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-sm text-[var(--color-text)] outline-none transition placeholder:text-gray-400 focus:border-[#C9BD55] focus:ring-2 focus:ring-[#F4E45A]/20";

  const labelClass =
    "mb-2 block text-sm font-medium text-[var(--color-text)]";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Task title */}
      <div>
        <label className={labelClass}>Task Title *</label>
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="What do you need to do?"
          maxLength={150}
          required
          className={inputClass}
        />
      </div>

      {/* Description */}
      <div>
        <label className={labelClass}>Description</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Add some details..."
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </div>

      {/* Priority and date */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Priority</label>
          <select
            name="priority"
            value={form.priority}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>
            {form.isRecurring ? "Start Date *" : "Due Date"}
          </label>
          <input
            type="date"
            name="dueDate"
            value={form.dueDate}
            onChange={handleChange}
            min={new Date().toLocaleDateString("en-CA")}
            required={form.isRecurring}
            className={inputClass}
          />
        </div>
      </div>

      {/* Recurrence toggle */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[#FAF9F5] p-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--color-text)]">
              Repeat this task
            </p>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Automatically generate future task occurrences.
            </p>
          </div>

          <input
            type="checkbox"
            name="isRecurring"
            checked={form.isRecurring}
            onChange={handleChange}
            className="h-5 w-5 shrink-0 cursor-pointer accent-[#D8C83D]"
          />
        </label>

        {form.isRecurring && (
          <div className="mt-5 space-y-4 border-t border-[#E7E5DC] pt-4">
            {/* Frequency */}
            <div>
              <label className={labelClass}>Repeat frequency</label>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Daily", value: "DAILY" },
                  { label: "Weekly", value: "WEEKLY" },
                  { label: "Monthly", value: "MONTHLY" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        frequency: option.value,
                      }))
                    }
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      form.frequency === option.value
                        ? "border-[#D8C83D] bg-[#F4E45A]/30 text-[#34362F]"
                        : "border-[var(--color-border)] bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interval */}
            <div>
              <label className={labelClass}>
                Repeat every
              </label>

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  name="interval"
                  min="1"
                  value={form.interval}
                  onChange={handleChange}
                  required
                  className={`${inputClass} max-w-24`}
                />

                <span className="text-sm text-gray-600">
                  {form.frequency === "DAILY"
                    ? "day(s)"
                    : form.frequency === "WEEKLY"
                      ? "week(s)"
                      : "month(s)"}
                </span>
              </div>
            </div>

            {/* Weekly weekdays */}
            {form.frequency === "WEEKLY" && (
              <div>
                <label className={labelClass}>
                  Repeat on
                </label>

                <div className="flex flex-wrap gap-2">
                  {weekdays.map((day) => {
                    const selected = form.daysOfWeek.includes(day.value);

                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleWeekday(day.value)}
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold transition ${
                          selected
                            ? "bg-[#252821] text-white"
                            : "border border-[var(--color-border)] bg-white text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Select one or more days.
                </p>
              </div>
            )}

            {/* Monthly explanation */}
            {form.frequency === "MONTHLY" && form.dueDate && (
              <div className="rounded-xl bg-[#F4E45A]/20 p-3">
                <p className="text-xs text-[#625A28]">
                  This task will repeat on day{" "}
                  <strong>
                    {new Date(`${form.dueDate}T00:00:00`).getDate()}
                  </strong>{" "}
                  of every selected month interval.
                </p>
              </div>
            )}

            {/* End date */}
            <div>
              <label className={labelClass}>
                End date
                <span className="ml-1 font-normal text-gray-400">
                  (Optional)
                </span>
              </label>

              <input
                type="date"
                name="endsAt"
                value={form.endsAt}
                onChange={handleChange}
                min={form.dueDate || new Date().toLocaleDateString("en-CA")}
                className={inputClass}
              />

              <p className="mt-1.5 text-xs text-gray-500">
                Leave empty to repeat indefinitely.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-xl border border-[var(--color-border)] bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-[#252821] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting
            ? "Creating..."
            : form.isRecurring
              ? "Create recurring task"
              : "Create task"}
        </button>
      </div>
    </form>
  );
};

export default TaskCreateForm;
