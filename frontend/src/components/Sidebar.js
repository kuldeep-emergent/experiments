import { motion } from "framer-motion";
import { ListChecks, Plus, SignOut, UserCircle } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Sidebar({
  user,
  lists,
  selectedListId,
  onSelectList,
  createForm,
  onCreateFormChange,
  onCreateList,
  creating,
  onLogout,
}) {
  return (
    <aside className="border-b border-zinc-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
      <div className="flex h-full flex-col gap-6 p-6 md:p-8">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" data-testid="sidebar-brand-overline">
                JustDoIt
              </p>
              <h2 className="font-[Cabinet_Grotesk] text-3xl font-black tracking-[-0.05em] text-zinc-950" data-testid="sidebar-brand-heading">
                Collaborative tasks
              </h2>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={onLogout}
              className="rounded-sm border border-zinc-200 bg-white px-3 text-zinc-700 shadow-none hover:bg-zinc-100 hover:text-zinc-950"
              data-testid="logout-button"
            >
              <SignOut weight="regular" />
            </Button>
          </div>

          <div className="border border-zinc-200 bg-zinc-50 p-4" data-testid="sidebar-user-card">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center border border-zinc-200 bg-white text-[#002fa7]">
                <UserCircle className="text-2xl" weight="regular" />
              </div>
              <div>
                <p className="font-[Cabinet_Grotesk] text-lg font-bold tracking-tight text-zinc-950" data-testid="sidebar-user-name">
                  {user?.name}
                </p>
                <p className="font-[Manrope] text-sm text-zinc-600" data-testid="sidebar-user-email">
                  {user?.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form className="space-y-3 border border-zinc-200 bg-white p-4" onSubmit={onCreateList} data-testid="create-list-form">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Create a list</p>
            <p className="mt-1 font-[Manrope] text-sm text-zinc-600">Make a personal list, then invite exactly who belongs there.</p>
          </div>
          <Input
            value={createForm.name}
            onChange={(event) => onCreateFormChange("name", event.target.value)}
            placeholder="Q2 launch tasks"
            className="h-11 rounded-sm border-zinc-200 bg-zinc-50 shadow-none"
            data-testid="create-list-name-input"
          />
          <Input
            value={createForm.description}
            onChange={(event) => onCreateFormChange("description", event.target.value)}
            placeholder="What is this list for?"
            className="h-11 rounded-sm border-zinc-200 bg-zinc-50 shadow-none"
            data-testid="create-list-description-input"
          />
          <Button
            type="submit"
            disabled={creating}
            className="h-11 w-full rounded-sm bg-[#002fa7] text-sm font-semibold uppercase tracking-[0.18em] text-white shadow-none hover:bg-[#002075]"
            data-testid="create-list-submit-button"
          >
            <Plus weight="bold" />
            {creating ? "Creating..." : "Add list"}
          </Button>
        </form>

        <div className="min-h-0 flex-1">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500" data-testid="sidebar-list-overline">
              Your lists
            </p>
            <div className="border border-zinc-200 bg-zinc-50 px-2 py-1 font-[JetBrains_Mono] text-xs text-zinc-600" data-testid="sidebar-list-count">
              {lists.length}
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto pr-1" data-testid="sidebar-list-container">
            {lists.map((list, index) => (
              <motion.button
                key={list.id}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.25 }}
                onClick={() => onSelectList(list.id)}
                className={`w-full border p-4 text-left transition-colors ${
                  selectedListId === list.id
                    ? "border-[#002fa7] bg-[#002fa7] text-white"
                    : "border-zinc-200 bg-white text-zinc-950 hover:bg-zinc-50"
                }`}
                data-testid={`list-card-${list.id}`}
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-[Cabinet_Grotesk] text-lg font-bold tracking-tight" data-testid={`list-name-${list.id}`}>
                      {list.name}
                    </p>
                    <p className={`mt-1 font-[Manrope] text-sm ${selectedListId === list.id ? "text-white/80" : "text-zinc-600"}`} data-testid={`list-description-${list.id}`}>
                      {list.description || "No description yet."}
                    </p>
                  </div>
                  <ListChecks className="text-xl" weight="regular" />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.18em]">
                  <span className={`border px-2 py-1 ${selectedListId === list.id ? "border-white/30 bg-white/10 text-white" : "border-zinc-200 bg-zinc-50 text-zinc-600"}`} data-testid={`list-role-${list.id}`}>
                    {list.current_user_role}
                  </span>
                  <span className={`border px-2 py-1 ${selectedListId === list.id ? "border-white/30 bg-white/10 text-white" : "border-zinc-200 bg-zinc-50 text-zinc-600"}`} data-testid={`list-task-count-${list.id}`}>
                    {list.completed_count}/{list.task_count} done
                  </span>
                </div>
              </motion.button>
            ))}

            {!lists.length && (
              <div className="border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center" data-testid="sidebar-empty-state">
                <p className="font-[Cabinet_Grotesk] text-xl font-bold tracking-tight text-zinc-950">No lists yet</p>
                <p className="mt-2 font-[Manrope] text-sm text-zinc-600">Create your first list to start organizing work.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}