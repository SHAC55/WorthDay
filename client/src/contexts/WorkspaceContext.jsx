
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useContext,
} from "react";

import { AuthContext } from "./AuthContext.jsx";

import {
  getUserWorkspaces,
  getWorkspaceDetails,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from "../services/workspace.service.js";

export const WorkspaceContext = createContext(null);

const STORAGE_KEY = "worthday_active_workspace";

const getWorkspaceList = (response) => {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.workspaces)) return payload.workspaces;

  return [];
};

const getWorkspacePayload = (response) => {
  const payload = response?.data ?? response;
  return payload?.data ?? payload;
};

export const WorkspaceProvider = ({ children }) => {
  const { user, isAuthenticated, isLoading: authLoading } =
    useContext(AuthContext);

  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load all workspaces
  const loadWorkspaces = useCallback(async () => {
    if (!isAuthenticated) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      setError(null);
      localStorage.removeItem(STORAGE_KEY);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await getUserWorkspaces();
      const workspaceList = getWorkspaceList(response);

      setWorkspaces(workspaceList);

      if (workspaceList.length === 0) {
        setActiveWorkspace(null);
        localStorage.removeItem(STORAGE_KEY);
        return;
      }

      const savedWorkspaceId = localStorage.getItem(STORAGE_KEY);

      const selectedWorkspace =
        workspaceList.find(
          (workspace) => workspace.id === savedWorkspaceId
        ) ?? workspaceList[0];

      const detailsResponse = await getWorkspaceDetails(
        selectedWorkspace.id
      );

      const workspaceDetails = getWorkspacePayload(detailsResponse);

      setActiveWorkspace(workspaceDetails);
      localStorage.setItem(STORAGE_KEY, workspaceDetails.id);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load workspaces"
      );

      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Switch active workspace
  const switchWorkspace = useCallback(
    async (workspaceId) => {
      if (!workspaceId) return;

      const workspaceExists = workspaces.some(
        (workspace) => workspace.id === workspaceId
      );

      if (!workspaceExists) {
        throw new Error("Workspace not found");
      }

      const response = await getWorkspaceDetails(workspaceId);
      const workspaceDetails = getWorkspacePayload(response);

      setActiveWorkspace(workspaceDetails);

      localStorage.setItem(STORAGE_KEY, workspaceDetails.id);

      return workspaceDetails;
    },
    [workspaces]
  );

  // Create workspace and automatically select it
  const createNewWorkspace = useCallback(async (workspaceData) => {
    const response = await createWorkspace(workspaceData);
    const createdWorkspace = getWorkspacePayload(response);

    if (!createdWorkspace?.id) {
      throw new Error(
        "Workspace was created, but its ID was missing from the response"
      );
    }

    const listResponse = await getUserWorkspaces();
    const updatedWorkspaces = getWorkspaceList(listResponse);

    setWorkspaces(updatedWorkspaces);

    const detailsResponse = await getWorkspaceDetails(
      createdWorkspace.id
    );

    const workspaceDetails = getWorkspacePayload(detailsResponse);

    setActiveWorkspace(workspaceDetails);

    localStorage.setItem(STORAGE_KEY, workspaceDetails.id);

    return workspaceDetails;
  }, []);

  // Update workspace details
  const updateExistingWorkspace = useCallback(
    async (workspaceId, workspaceData) => {
      await updateWorkspace(workspaceId, workspaceData);

      // Refresh workspace list
      const listResponse = await getUserWorkspaces();
      const updatedWorkspaces = getWorkspaceList(listResponse);

      setWorkspaces(updatedWorkspaces);

      // Fetch updated workspace details
      const detailsResponse = await getWorkspaceDetails(workspaceId);
      const updatedWorkspace = getWorkspacePayload(detailsResponse);

      // Update active workspace only if this is the selected workspace
      if (activeWorkspace?.id === workspaceId) {
        setActiveWorkspace(updatedWorkspace);
      }

      return updatedWorkspace;
    },
    [activeWorkspace?.id]
  );

  // Delete workspace
  const deleteExistingWorkspace = useCallback(
    async (workspaceId) => {
      await deleteWorkspace(workspaceId);

      // Refresh workspace list
      const listResponse = await getUserWorkspaces();
      const updatedWorkspaces = getWorkspaceList(listResponse);

      setWorkspaces(updatedWorkspaces);

      const wasActiveWorkspace =
        activeWorkspace?.id === workspaceId;

      if (wasActiveWorkspace) {
        if (updatedWorkspaces.length === 0) {
          setActiveWorkspace(null);
          localStorage.removeItem(STORAGE_KEY);
        } else {
          const savedWorkspaceId = localStorage.getItem(STORAGE_KEY);

          const nextWorkspace =
            updatedWorkspaces.find(
              (workspace) => workspace.id === savedWorkspaceId
            ) ?? updatedWorkspaces[0];

          const detailsResponse = await getWorkspaceDetails(
            nextWorkspace.id
          );

          const workspaceDetails = getWorkspacePayload(detailsResponse);

          setActiveWorkspace(workspaceDetails);
          localStorage.setItem(STORAGE_KEY, workspaceDetails.id);
        }
      }

      return true;
    },
    [activeWorkspace?.id]
  );

  // Load workspaces after authentication
  useEffect(() => {
    if (authLoading) return;

    loadWorkspaces();
  }, [authLoading, user?.id, loadWorkspaces]);

  const value = useMemo(
    () => ({
      workspaces,
      activeWorkspace,
      activeWorkspaceId: activeWorkspace?.id ?? null,
      isLoading,
      error,
      loadWorkspaces,
      switchWorkspace,
      createNewWorkspace,
      updateExistingWorkspace,
      deleteExistingWorkspace,
    }),
    [
      workspaces,
      activeWorkspace,
      isLoading,
      error,
      loadWorkspaces,
      switchWorkspace,
      createNewWorkspace,
      updateExistingWorkspace,
      deleteExistingWorkspace,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
};
