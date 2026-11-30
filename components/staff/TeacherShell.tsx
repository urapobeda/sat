"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BearIcon } from "@/components/dashboard/BearIcon";
import { StudentAccount, StudentAccountProvider } from "@/components/dashboard/StudentAccount";
import type { UserRole } from "@/lib/roles";
import { CalendarDays, ClipboardList, FolderOpen, GraduationCap, Home, ShieldCheck, Users, BookOpen } from "lucide-react";
import { HoverSidebar, SidebarPin } from "@/components/dashboard/HoverSidebar";

export const teacherLinks = [
  ["/teacher", "Overview"], ["/teacher/groups", "Groups"],
  ["/teacher/homework", "Homework"], ["/teacher/students", "Students"],
  ["/teacher/schedule", "Schedule"], ["/teacher/vocabulary", "Vocabulary"], ["/teacher/materials", "Materials"]
] as const;

export function TeacherShell({ children, role }: { children: ReactNode; role: UserRole }) {
  const pathname = usePathname();
  const icons = [Home,Users,ClipboardList,GraduationCap,CalendarDays,BookOpen,FolderOpen];
  function navigation(rail=false) {
    return <nav aria-label="Teacher workspace" className={rail?'hub-sidebar-navigation min-h-0 flex-1 space-y-1 overflow-y-auto':'flex flex-wrap gap-1'}>
      {teacherLinks.map(([href,label],index)=>{const Icon=icons[index];return <Link key={href} href={href} aria-label={label} aria-current={pathname===href||(href!=='/teacher'&&pathname.startsWith(href+'/'))?'page':undefined} className={`hub-nav-link ${rail?'hub-sidebar-link':'gap-3 px-3'}`}><Icon size={18} strokeWidth={1.8} aria-hidden="true" className="shrink-0"/><span className={rail?'hub-sidebar-label':undefined}>{label}</span></Link>;})}
      {role==='admin'?<Link href="/admin/users" aria-label="Users" aria-current={pathname.startsWith('/admin')?'page':undefined} className={`hub-nav-link ${rail?'hub-sidebar-link':'gap-3 px-3'}`}><ShieldCheck size={18} aria-hidden="true" className="shrink-0"/><span className={rail?'hub-sidebar-label':undefined}>Users</span></Link>:null}
    </nav>;
  }
  return (
    <StudentAccountProvider>
      <div className="hub-shell min-h-dvh lg:flex">
        <aside className="hub-sidebar flex flex-col gap-5 p-4 lg:hidden">
          <Link href="/teacher" className="flex items-center gap-3 font-bold"><span className="grid size-9 place-items-center rounded-xl bg-blue-500 text-white"><BearIcon size={24} /></span>SAT Hub</Link>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Teacher workspace</p>
          {navigation()}
          <div className="space-y-3 border-t border-white/10 pt-4 lg:mt-auto">
            <StudentAccount />
          </div>
        </aside>
        <HoverSidebar label="Teacher sidebar">{({compact,pinned,togglePin})=><>
          <div className="hub-sidebar-header"><Link href="/teacher" aria-label="SAT Hub teacher overview" className="flex min-w-0 items-center gap-2.5 font-bold"><span className="hub-sidebar-brand-mark grid size-9 shrink-0 place-items-center rounded-xl bg-blue-500 text-white"><BearIcon size={24}/></span><span className="hub-sidebar-label">SAT Hub</span></Link><SidebarPin pinned={pinned} onClick={togglePin}/></div>
          <p className="hub-sidebar-section">Teacher workspace</p>
          {navigation(true)}
          <div className="hub-sidebar-account min-w-0"><StudentAccount compact={compact}/></div>
        </>}</HoverSidebar>
        <main className="min-w-0 flex-1 px-4 py-6 sm:p-8"><div className="mx-auto max-w-7xl">{children}</div></main>
      </div>
    </StudentAccountProvider>
  );
}
