
import { useContext } from "react";

import { WorkspaceContext } from "./contexts/WorkspaceContext.jsx";
import { TaskProvider } from "./contexts/TaskContext.jsx";

const WorkspaceTaskProvider = ({ children }) => {
  const { activeWorkspaceId } = useContext(WorkspaceContext);

  return (
    <TaskProvider workspaceId={activeWorkspaceId}>
      {children}
    </TaskProvider>
  );
};

export default WorkspaceTaskProvider;
