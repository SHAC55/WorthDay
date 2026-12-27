
import { useContext } from "react";
import { TaskContext } from "../contexts/TaskContext.jsx";

const useTasks = () => {
  const context = useContext(TaskContext);

  if (context === null) {
    throw new Error("useTasks must be used within TaskProvider");
  }

  return context;
};

export default useTasks;
