import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster, toast } from "sonner";
import "@/App.css";

import AuthScreen from "@/components/AuthScreen";
import Sidebar from "@/components/Sidebar";
import WorkspaceView from "@/components/WorkspaceView";
import api, { getApiErrorMessage, setAuthToken } from "@/lib/api";

const TOKEN_STORAGE_KEY = "flowboard_access_token";

const initialAuthForm = {
  name: "",
  email: "",
  password: "",
};

const initialCreateListForm = {
  name: "",
  description: "",
};

const initialInviteForm = {
  email: "",
  role: "member",
};

const initialTaskForm = {
  title: "",
  description: "",
};

function DashboardLayout({ sidebar, workspace }) {
  return (
    <div className="min-h-screen bg-[#fafafa] lg:grid lg:grid-cols-[360px_1fr]" data-testid="dashboard-layout">
      {sidebar}
      {workspace}
    </div>
  );
}

function BootScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fafafa]" data-testid="boot-screen">
      <div className="border border-zinc-200 bg-white px-8 py-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Loading</p>
        <p className="mt-3 font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">Preparing your workspace</p>
      </div>
    </div>
  );
}

function AppShell() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [lists, setLists] = useState([]);
  const [selectedListId, setSelectedListId] = useState(null);
  const [selectedList, setSelectedList] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(initialAuthForm);
  const [createListForm, setCreateListForm] = useState(initialCreateListForm);
  const [inviteForm, setInviteForm] = useState(initialInviteForm);
  const [taskForm, setTaskForm] = useState(initialTaskForm);
  const [editingList, setEditingList] = useState({ name: "", description: "" });
  const [editingTask, setEditingTask] = useState(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [creatingList, setCreatingList] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const authenticated = useMemo(() => Boolean(token), [token]);

  const resetWorkspace = useCallback(() => {
    setUser(null);
    setLists([]);
    setSelectedListId(null);
    setSelectedList(null);
    setInviteForm(initialInviteForm);
    setTaskForm(initialTaskForm);
    setEditingTask(null);
    setEditingList({ name: "", description: "" });
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setAuthToken("");
    setToken("");
    resetWorkspace();
  }, [resetWorkspace]);

  const fetchLists = useCallback(
    async (preferredListId) => {
      const response = await api.get("/lists");
      const nextLists = response.data;
      setLists(nextLists);

      const preferredExists = nextLists.some((item) => item.id === preferredListId);
      const currentExists = nextLists.some((item) => item.id === selectedListId);
      const nextSelectedId = preferredExists
        ? preferredListId
        : currentExists
          ? selectedListId
          : nextLists[0]?.id || null;

      setSelectedListId(nextSelectedId);
      if (!nextSelectedId) {
        setSelectedList(null);
      }
      return nextLists;
    },
    [selectedListId],
  );

  const fetchSelectedList = useCallback(async (listId) => {
    if (!listId) {
      setSelectedList(null);
      return null;
    }

    setWorkspaceLoading(true);
    try {
      const response = await api.get(`/lists/${listId}`);
      setSelectedList(response.data);
      setEditingList({ name: response.data.name, description: response.data.description });
      return response.data;
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setBooting(false);
        return;
      }

      try {
        const meResponse = await api.get("/auth/me");
        setUser(meResponse.data);
        await fetchLists();
      } catch (error) {
        toast.error(getApiErrorMessage(error));
        handleLogout();
      } finally {
        setBooting(false);
      }
    };

    bootstrap();
  }, [fetchLists, handleLogout, token]);

  useEffect(() => {
    if (!authenticated || !selectedListId) {
      setSelectedList(null);
      return;
    }

    fetchSelectedList(selectedListId).catch((error) => {
      toast.error(getApiErrorMessage(error));
    });
  }, [authenticated, fetchSelectedList, selectedListId]);

  const handleAuthFormChange = (field, value) => {
    setAuthForm((current) => ({ ...current, [field]: value }));
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthSubmitting(true);

    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload = authMode === "login"
        ? { email: authForm.email, password: authForm.password }
        : authForm;
      const response = await api.post(endpoint, payload);
      localStorage.setItem(TOKEN_STORAGE_KEY, response.data.access_token);
      setToken(response.data.access_token);
      setUser(response.data.user);
      setAuthForm(initialAuthForm);
      toast.success(authMode === "login" ? "Welcome back." : "Your workspace is ready.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCreateList = async (event) => {
    event.preventDefault();
    setCreatingList(true);
    try {
      const response = await api.post("/lists", createListForm);
      setCreateListForm(initialCreateListForm);
      await fetchLists(response.data.id);
      await fetchSelectedList(response.data.id);
      toast.success("List created.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setCreatingList(false);
    }
  };

  const handleSaveList = async () => {
    if (!selectedListId) return;
    try {
      await api.patch(`/lists/${selectedListId}`, editingList);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("List details updated.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!selectedListId) return;
    try {
      await api.post(`/lists/${selectedListId}/invite`, inviteForm);
      setInviteForm(initialInviteForm);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Invite sent.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    if (!selectedListId) return;
    try {
      await api.post(`/lists/${selectedListId}/tasks`, taskForm);
      setTaskForm(initialTaskForm);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Task added.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleSaveTask = async () => {
    if (!editingTask?.id) return;
    try {
      await api.patch(`/tasks/${editingTask.id}`, {
        title: editingTask.title,
        description: editingTask.description,
      });
      setEditingTask(null);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Task updated.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleToggleTask = async (taskId, completed) => {
    try {
      await api.patch(`/tasks/${taskId}`, { completed });
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Task deleted.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleUpdateMemberRole = async (memberUserId, role) => {
    try {
      await api.patch(`/lists/${selectedListId}/members/${memberUserId}`, { role });
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Role updated.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleRemoveMember = async (memberUserId) => {
    if (!window.confirm("Remove this collaborator from the list?")) return;
    try {
      await api.delete(`/lists/${selectedListId}/members/${memberUserId}`);
      await fetchSelectedList(selectedListId);
      await fetchLists(selectedListId);
      toast.success("Collaborator removed.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const dashboard = (
    <DashboardLayout
      sidebar={
        <Sidebar
          user={user}
          lists={lists}
          selectedListId={selectedListId}
          onSelectList={setSelectedListId}
          createForm={createListForm}
          onCreateFormChange={(field, value) => setCreateListForm((current) => ({ ...current, [field]: value }))}
          onCreateList={handleCreateList}
          creating={creatingList}
          onLogout={handleLogout}
        />
      }
      workspace={
        <WorkspaceView
          list={selectedList}
          loading={workspaceLoading}
          editingList={editingList}
          onEditingListChange={(field, value) => setEditingList((current) => ({ ...current, [field]: value }))}
          onSaveList={handleSaveList}
          inviteForm={inviteForm}
          onInviteFormChange={(field, value) => setInviteForm((current) => ({ ...current, [field]: value }))}
          onInvite={handleInvite}
          taskForm={taskForm}
          onTaskFormChange={(field, value) => setTaskForm((current) => ({ ...current, [field]: value }))}
          onCreateTask={handleCreateTask}
          editingTask={editingTask}
          onStartTaskEdit={(task) => setEditingTask({ id: task.id, title: task.title, description: task.description })}
          onEditingTaskChange={(field, value) => setEditingTask((current) => ({ ...current, [field]: value }))}
          onCancelTaskEdit={() => setEditingTask(null)}
          onSaveTask={handleSaveTask}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
          onUpdateMemberRole={handleUpdateMemberRole}
          onRemoveMember={handleRemoveMember}
        />
      }
    />
  );

  if (booting) {
    return <BootScreen />;
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to={authenticated ? "/app" : "/auth"} replace />} />
        <Route
          path="/auth"
          element={authenticated ? <Navigate to="/app" replace /> : <AuthScreen mode={authMode} onModeChange={setAuthMode} form={authForm} onFormChange={handleAuthFormChange} onSubmit={handleAuthSubmit} submitting={authSubmitting} />}
        />
        <Route path="/app" element={authenticated ? dashboard : <Navigate to="/auth" replace />} />
      </Routes>
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
