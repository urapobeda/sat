"use client";
import { Pin, PinOff } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

type SidebarState = {compact: boolean; pinned: boolean; togglePin: () => void};
export function HoverSidebar({children,label='Main sidebar'}:{children:(state:SidebarState)=>ReactNode;label?:string}) {
  const [pinned,setPinned]=useState(false),[hovered,setHovered]=useState(false),[keyboard,setKeyboard]=useState(false),[menuOpen,setMenuOpen]=useState(false);
  const root=useRef<HTMLElement>(null);
  const hoverTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>{
    const sidebar=root.current;
    const toggle=(event:Event)=>{const target=event.target;if(target instanceof HTMLElement&&target.hasAttribute('popover'))setMenuOpen(target.matches(':popover-open'));};
    // Native popover toggle events do not bubble. Keep the rail open while account actions are used.
    sidebar?.addEventListener('toggle',toggle,true);
    return()=>{sidebar?.removeEventListener('toggle',toggle,true);clearTimeout(hoverTimer.current);};
  },[]);
  const expanded=pinned||hovered||keyboard||menuOpen;
  return <div className="hub-sidebar-slot" data-pinned={pinned}>
    <aside ref={root} aria-label={label} className="hub-sidebar hub-hover-sidebar" data-expanded={expanded}
      onPointerEnter={event=>{if(event.pointerType==='mouse'){clearTimeout(hoverTimer.current);hoverTimer.current=setTimeout(()=>setHovered(true),40);}}}
      onPointerLeave={event=>{if(event.pointerType==='mouse'){clearTimeout(hoverTimer.current);hoverTimer.current=setTimeout(()=>setHovered(false),80);}}}
      onFocusCapture={event=>{if(event.target.matches(':focus-visible'))setKeyboard(true);}}
      onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setKeyboard(false);}}
    >{children({compact:!expanded,pinned,togglePin:()=>setPinned(value=>!value)})}</aside>
  </div>;
}

export function SidebarPin({pinned,onClick}:{pinned:boolean;onClick:()=>void}) {
  return <button aria-label={pinned?'Unpin navigation':'Pin navigation'} aria-pressed={pinned} title={pinned?'Unpin navigation':'Pin navigation'} className="hub-sidebar-pin" type="button" onClick={onClick}>
    {pinned?<PinOff aria-hidden="true" size={16}/>:<Pin aria-hidden="true" size={16}/>}
    <span className="sr-only">{pinned?'Unpin navigation':'Pin navigation'}</span>
  </button>;
}
