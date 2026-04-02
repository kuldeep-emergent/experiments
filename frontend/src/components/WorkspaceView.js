import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle,
  Crown,
  NotePencil,
  Trash,
  UserPlus,
  UsersThree,
  Shield,
  User,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

const EMPTY_IMAGE =
  "https://static.stage-images.emergentagent.com/jobs/f8dcbe41-265f-4875-a4ed-8fe0da8325f3/images/68b1d40cf2dfc279e0e0a1a0836018f31f06398c262321a4dfb6972103fd8b9a.png";

const roleIconMap = {
  owner: Crown,
  admin: Shield,
  member: User,
};

export default function WorkspaceView({
  list,
  loading,
  editingList,
  onEditingListChange,
  onSaveList,
  inviteForm,
  onInviteFormChange,
  onInvite,
  taskForm,
  onTaskFormChange,
  onCreateTask,
  editingTask,
  onStartTaskEdit,
  onEditingTaskChange,
  onCancelTaskEdit,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
  onUpdateMemberRole,
  onRemoveMember,
}) {
  const completionPercent = useMemo(() => {
    if (!list?.task_count) {
      return 0;
    }
    return Math.round((list.completed_count / list.task_count) * 100);
  }, [list]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fafafa] p-6 md:p-8" data-testid="workspace-loading-state">
        <div className="grid animate-pulse gap-6 lg:grid-cols-[1.7fr_1fr]">
          <div className="space-y-6">
            <div className="h-44 border border-zinc-200 bg-white" />
            <div className="h-72 border border-zinc-200 bg-white" />
          </div>
          <div className="h-[32rem] border border-zinc-200 bg-white" />
        </div>
      </main>
    );
  }

  if (!list) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fafafa] p-6 md:p-8" data-testid="workspace-empty-screen">
        <div className="max-w-2xl border border-zinc-200 bg-white p-8 text-center sm:p-10">
          <div className="mx-auto mb-6 aspect-[16/10] max-w-xl overflow-hidden border border-zinc-200 bg-zinc-50">
            <img src={EMPTY_IMAGE} alt="Empty workspace" className="h-full w-full object-cover" data-testid="empty-workspace-image" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500" data-testid="empty-workspace-overline">
            Ready when you are
          </p>
          <h1 className="mt-3 font-[Cabinet_Grotesk] text-4xl font-black tracking-[-0.05em] text-zinc-950" data-testid="empty-workspace-heading">
            Create a list to start collaborating.
          </h1>
          <p className="mt-4 font-[Manrope] text-base leading-relaxed text-zinc-600" data-testid="empty-workspace-description">
            Add a personal workspace in the left panel, then bring in admins or members only when the list is ready.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafafa] p-6 md:p-8" data-testid="workspace-main-view">
      <div className="page-lines pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative z-10 grid items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <section className="border border-zinc-200 bg-white p-6 md:p-8" data-testid="list-summary-panel">
            <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr] xl:items-end">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                  <span data-testid="selected-list-role-badge">{list.current_user_role}</span>
                  <span className="border border-zinc-200 bg-zinc-50 px-2 py-1" data-testid="selected-list-member-count">
                    {list.members.length} collaborators
                  </span>
                </div>
                {list.can_manage_members ? (
                  <div className="space-y-3">
                    <Input
                      value={editingList.name}
                      onChange={(event) => onEditingListChange("name", event.target.value)}
                      className="h-12 rounded-sm border-zinc-200 bg-zinc-50 font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950 shadow-none sm:text-4xl"
                      data-testid="list-name-edit-input"
                    />
                    <textarea
                      value={editingList.description}
                      onChange={(event) => onEditingListChange("description", event.target.value)}
                      className="min-h-[110px] w-full rounded-none border border-zinc-200 bg-zinc-50 p-4 font-[Manrope] text-base text-zinc-700 outline-none transition-[border-color,box-shadow] focus:border-[#002fa7] focus:ring-2 focus:ring-[#002fa7]/10"
                      placeholder="Describe what this list is for"
                      data-testid="list-description-edit-input"
                    />
                    <Button
                      type="button"
                      onClick={onSaveList}
                      className="h-11 rounded-sm bg-[#002fa7] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-none hover:bg-[#002075]"
                      data-testid="save-list-button"
                    >
                      <NotePencil weight="bold" />
                      Save list details
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h1 className="font-[Cabinet_Grotesk] text-4xl font-black tracking-[-0.05em] text-zinc-950 sm:text-5xl" data-testid="selected-list-name">
                      {list.name}
                    </h1>
                    <p className="max-w-3xl font-[Manrope] text-base leading-relaxed text-zinc-600" data-testid="selected-list-description">
                      {list.description || "This shared list has no description yet."}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                <div className="border border-zinc-200 bg-zinc-50 p-4" data-testid="selected-list-total-tasks">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Tasks</p>
                  <p className="mt-2 font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">{list.task_count}</p>
                </div>
                <div className="border border-zinc-200 bg-zinc-50 p-4" data-testid="selected-list-completed-tasks">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Completed</p>
                  <p className="mt-2 font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">{list.completed_count}</p>
                </div>
                <div className="border border-zinc-200 bg-zinc-50 p-4" data-testid="selected-list-progress-panel">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Progress</p>
                  <p className="mt-2 font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">{completionPercent}%</p>
                </div>
              </div>
            </div>
          </section>

          <section className="border border-zinc-200 bg-white p-6 md:p-8" data-testid="create-task-panel">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Task composer</p>
                <h2 className="font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">Add the next task</h2>
              </div>
              <div className="hidden border border-zinc-200 bg-zinc-50 px-3 py-2 font-[JetBrains_Mono] text-xs uppercase tracking-[0.18em] text-zinc-500 md:block" data-testid="task-panel-role">
                {list.current_user_role}
              </div>
            </div>

            <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto]" onSubmit={onCreateTask} data-testid="create-task-form">
              <Input
                value={taskForm.title}
                onChange={(event) => onTaskFormChange("title", event.target.value)}
                placeholder="Write homepage copy"
                className="h-12 rounded-sm border-zinc-200 bg-zinc-50 shadow-none"
                data-testid="create-task-title-input"
              />
              <Input
                value={taskForm.description}
                onChange={(event) => onTaskFormChange("description", event.target.value)}
                placeholder="Optional context"
                className="h-12 rounded-sm border-zinc-200 bg-zinc-50 shadow-none"
                data-testid="create-task-description-input"
              />
              <Button
                type="submit"
                className="h-12 rounded-sm bg-[#002fa7] px-5 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-none hover:bg-[#002075]"
                data-testid="create-task-button"
              >
                Add task
              </Button>
            </form>
          </section>

          <section className="border border-zinc-200 bg-white p-6 md:p-8" data-testid="task-list-panel">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Task list</p>
                <h2 className="font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">Everything in motion</h2>
              </div>
              <div className="border border-zinc-200 bg-zinc-50 px-3 py-2 font-[JetBrains_Mono] text-xs uppercase tracking-[0.18em] text-zinc-500" data-testid="task-list-count">
                {list.tasks.length} items
              </div>
            </div>

            <AnimatePresence>
              <div className="space-y-3" data-testid="task-list-container">
                {list.tasks.map((task, index) => {
                  const isEditing = editingTask?.id === task.id;
                  return (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ delay: index * 0.03, duration: 0.2 }}
                      className={`border p-4 transition-[transform,border-color,background-color] duration-200 ${
                        task.completed ? "border-zinc-200 bg-zinc-50" : "border-zinc-200 bg-white hover:-translate-y-0.5 hover:border-zinc-300"
                      }`}
                      data-testid={`task-row-${task.id}`}
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                          <Checkbox
                            checked={task.completed}
                            onCheckedChange={(checked) => onToggleTask(task.id, Boolean(checked))}
                            className="mt-1 h-5 w-5 rounded-sm border-zinc-400 data-[state=checked]:border-[#002fa7] data-[state=checked]:bg-[#002fa7]"
                            data-testid={`task-toggle-${task.id}`}
                          />

                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <div className="space-y-3" data-testid={`task-edit-form-${task.id}`}>
                                <Input
                                  value={editingTask.title}
                                  onChange={(event) => onEditingTaskChange("title", event.target.value)}
                                  className="h-11 rounded-sm border-zinc-200 bg-zinc-50 shadow-none"
                                  data-testid={`task-edit-title-input-${task.id}`}
                                />
                                <textarea
                                  value={editingTask.description}
                                  onChange={(event) => onEditingTaskChange("description", event.target.value)}
                                  className="min-h-[96px] w-full rounded-none border border-zinc-200 bg-zinc-50 p-3 font-[Manrope] text-sm text-zinc-700 outline-none transition-[border-color,box-shadow] focus:border-[#002fa7] focus:ring-2 focus:ring-[#002fa7]/10"
                                  data-testid={`task-edit-description-input-${task.id}`}
                                />
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    type="button"
                                    onClick={onSaveTask}
                                    className="h-10 rounded-sm bg-[#002fa7] px-4 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-none hover:bg-[#002075]"
                                    data-testid={`save-task-button-${task.id}`}
                                  >
                                    Save task
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onCancelTaskEdit}
                                    className="h-10 rounded-sm border-zinc-200 bg-white px-4 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-700 shadow-none hover:bg-zinc-50"
                                    data-testid={`cancel-task-edit-button-${task.id}`}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className={`font-[Cabinet_Grotesk] text-2xl font-bold tracking-tight ${task.completed ? "text-zinc-400 line-through" : "text-zinc-950"}`} data-testid={`task-title-${task.id}`}>
                                    {task.title}
                                  </p>
                                  {task.completed && (
                                    <span className="inline-flex items-center gap-1 border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700" data-testid={`task-completed-badge-${task.id}`}>
                                      <CheckCircle weight="fill" />
                                      Done
                                    </span>
                                  )}
                                </div>
                                <p className={`mt-2 font-[Manrope] text-sm leading-relaxed ${task.completed ? "text-zinc-400" : "text-zinc-600"}`} data-testid={`task-description-${task.id}`}>
                                  {task.description || "No extra notes."}
                                </p>
                              </>
                            )}
                          </div>
                        </div>

                        {!isEditing && (
                          <div className="flex shrink-0 gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => onStartTaskEdit(task)}
                              className="h-10 rounded-sm border-zinc-200 bg-white px-3 text-zinc-700 shadow-none hover:bg-zinc-50"
                              data-testid={`edit-task-button-${task.id}`}
                            >
                              <NotePencil weight="regular" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => onDeleteTask(task.id)}
                              className="h-10 rounded-sm border-rose-200 bg-white px-3 text-rose-600 shadow-none hover:bg-rose-50"
                              data-testid={`delete-task-button-${task.id}`}
                            >
                              <Trash weight="regular" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </AnimatePresence>

            {!list.tasks.length && (
              <div className="mt-6 border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center" data-testid="task-empty-state">
                <p className="font-[Cabinet_Grotesk] text-2xl font-bold tracking-tight text-zinc-950">No tasks yet</p>
                <p className="mt-2 font-[Manrope] text-sm text-zinc-600">Add your first task above to give this list momentum.</p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="border border-zinc-200 bg-white p-6" data-testid="member-panel">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Collaborators</p>
                <h2 className="font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950">People on this list</h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center border border-zinc-200 bg-zinc-50 text-[#002fa7]">
                <UsersThree className="text-2xl" weight="regular" />
              </div>
            </div>

            {list.can_manage_members && (
              <form className="space-y-3 border border-zinc-200 bg-zinc-50 p-4" onSubmit={onInvite} data-testid="invite-member-form">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Invite someone</p>
                  <p className="mt-1 font-[Manrope] text-sm text-zinc-600">If they already have an account, access appears instantly.</p>
                </div>
                <Input
                  value={inviteForm.email}
                  onChange={(event) => onInviteFormChange("email", event.target.value)}
                  type="email"
                  placeholder="teammate@company.com"
                  className="h-11 rounded-sm border-zinc-200 bg-white shadow-none"
                  data-testid="invite-email-input"
                />
                <select
                  value={inviteForm.role}
                  onChange={(event) => onInviteFormChange("role", event.target.value)}
                  className="h-11 w-full rounded-none border border-zinc-200 bg-white px-3 font-[Manrope] text-sm text-zinc-700 outline-none transition-[border-color,box-shadow] focus:border-[#002fa7] focus:ring-2 focus:ring-[#002fa7]/10"
                  data-testid="invite-role-select"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
                <Button
                  type="submit"
                  className="h-11 w-full rounded-sm bg-[#002fa7] text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-none hover:bg-[#002075]"
                  data-testid="invite-member-button"
                >
                  <UserPlus weight="bold" />
                  Send invite
                </Button>
              </form>
            )}

            <div className="mt-4 space-y-3" data-testid="member-list-container">
              {list.members.map((member) => {
                const Icon = roleIconMap[member.role] || User;
                const canEditMember = list.current_user_role === "owner" && member.role !== "owner" && member.user_id;
                return (
                  <div key={`${member.email}-${member.role}`} className="border border-zinc-200 p-4" data-testid={`member-row-${member.email.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Icon className="text-lg text-[#002fa7]" weight="regular" />
                          <p className="truncate font-[Cabinet_Grotesk] text-lg font-bold tracking-tight text-zinc-950" data-testid={`member-name-${member.email.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                            {member.name}
                          </p>
                        </div>
                        <p className="mt-1 break-all font-[Manrope] text-sm text-zinc-600" data-testid={`member-email-${member.email.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                          {member.email}
                        </p>
                      </div>
                      <span className={`border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.18em] ${member.status === "active" ? "border-zinc-200 bg-zinc-50 text-zinc-600" : "border-amber-200 bg-amber-50 text-amber-700"}`} data-testid={`member-status-${member.email.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                        {member.status}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {canEditMember ? (
                        <select
                          value={member.role}
                          onChange={(event) => onUpdateMemberRole(member.user_id, event.target.value)}
                          className="h-10 flex-1 rounded-none border border-zinc-200 bg-zinc-50 px-3 font-[Manrope] text-sm text-zinc-700 outline-none transition-[border-color,box-shadow] focus:border-[#002fa7] focus:ring-2 focus:ring-[#002fa7]/10"
                          data-testid={`member-role-select-${member.user_id}`}
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <div className="border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-600" data-testid={`member-role-${member.email.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                          {member.role}
                        </div>
                      )}

                      {canEditMember && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => onRemoveMember(member.user_id)}
                          className="h-10 rounded-sm border-rose-200 bg-white px-3 text-rose-600 shadow-none hover:bg-rose-50"
                          data-testid={`remove-member-button-${member.user_id}`}
                        >
                          <Trash weight="regular" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}