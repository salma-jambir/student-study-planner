(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
  let tasks = read("studybloom-tasks", []);
  let subjects = read("studybloom-subjects", ["Web Development","Mathematics","English"]);
  let editingId = null, calendarDate = new Date(), selectedDate = dateKey(new Date());
  let timerSeconds = 25 * 60, timerInterval = null;
  const dialog = $("#task-dialog"), form = $("#task-form");
  const safeTasks = Array.isArray(tasks) ? tasks.filter(t => t && typeof t.title === "string").map(t => ({id:String(t.id ?? Date.now()+Math.random()),title:t.title,subject:t.subject||"",date:t.date||"",priority:["High","Normal","Low"].includes(t.priority)?t.priority:"Normal",done:Boolean(t.done)})) : [];
  tasks = safeTasks; subjects = Array.isArray(subjects) ? subjects.filter(s => typeof s === "string") : [];
  function dateKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  function save(){localStorage.setItem("studybloom-tasks",JSON.stringify(tasks));localStorage.setItem("studybloom-subjects",JSON.stringify(subjects));}
  function daysUntil(value){const target=new Date(`${value}T00:00:00`),start=new Date();start.setHours(0,0,0,0);return Math.round((target-start)/86400000);}
  function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2300);}
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function renderTasks(){
    const filter=$("#task-filter").value, priority=$("#priority-filter").value, query=$("#task-search").value.trim().toLowerCase();
    const shown=tasks.filter(t=>(filter==="all"||(filter==="active"&&!t.done)||(filter==="completed"&&t.done)||(filter==="overdue"&&!t.done&&t.date&&daysUntil(t.date)<0))&&(priority==="all"||t.priority===priority)&&(!query||`${t.title} ${t.subject}`.toLowerCase().includes(query)));
    const list=$("#task-list");list.replaceChildren();
    if(!shown.length){const empty=el("div","empty-state");empty.append(el("span","","✿"),el("strong","",tasks.length?"No tasks match your filters":"Your study list is waiting"),el("p","",tasks.length?"Try changing your search or filters.":"Add your first task to get started."));list.append(empty);}
    shown.forEach(task=>{
      const item=el("article",`task-item${task.done?" done":""}`),check=el("input","task-check");check.type="checkbox";check.checked=task.done;check.setAttribute("aria-label",`Mark ${task.title} complete`);
      check.addEventListener("change",()=>{task.done=check.checked;save();render();});
      const info=el("div","task-info"),title=el("div","task-title",task.title),meta=el("div","task-meta",[task.subject||"General",task.date?(daysUntil(task.date)<0&&!task.done?"Overdue · ":"Due ")+new Date(`${task.date}T00:00:00`).toLocaleDateString():"No due date"].join(" · "));info.append(title,meta);
      const badge=el("span",`priority ${task.priority}`,task.priority),actions=el("div","task-actions");
      const edit=el("button","task-action","✎");edit.type="button";edit.title="Edit task";edit.setAttribute("aria-label",`Edit ${task.title}`);edit.addEventListener("click",()=>openEditor(task));
      const del=el("button","task-action","×");del.type="button";del.title="Delete task";del.setAttribute("aria-label",`Delete ${task.title}`);del.addEventListener("click",()=>{if(confirm(`Delete "${task.title}"?`)){tasks=tasks.filter(t=>t.id!==task.id);save();render();toast("Task deleted.");}});
      actions.append(edit,del);item.append(check,info,badge,actions);list.append(item);
    });
    const total=tasks.length,completed=tasks.filter(t=>t.done).length,due=tasks.filter(t=>!t.done&&t.date&&daysUntil(t.date)>=0&&daysUntil(t.date)<=7).length,pct=total?Math.round(completed/total*100):0;
    $("#total-count").textContent=total;$("#completed-count").textContent=completed;$("#due-count").textContent=due;$("#progress-value").textContent=`${pct}%`;$("#ring-value").textContent=`${pct}%`;
    $("#progress-ring").style.background=`conic-gradient(var(--purple) ${pct}%, var(--border) ${pct}%)`;$("#progress-note").textContent=pct===100&&total?"Wonderful work — every task is complete!":"Every task you finish is a step forward. Keep going!";
  }
  function renderSubjects(){
    const box=$("#subject-list"),options=$("#subject-options");box.replaceChildren();options.replaceChildren();
    subjects.forEach((subject,index)=>{const chip=el("span","subject-chip",subject),remove=el("button","","×");remove.type="button";remove.title=`Remove ${subject}`;remove.setAttribute("aria-label",`Remove ${subject}`);remove.addEventListener("click",()=>{if(confirm(`Remove subject "${subject}"? Tasks will remain saved.`)){subjects.splice(index,1);save();renderSubjects();}});chip.append(remove);box.append(chip);const opt=el("option");opt.value=subject;options.append(opt);});
  }
  function renderCalendar(){
    const year=calendarDate.getFullYear(),month=calendarDate.getMonth(),first=new Date(year,month,1),start=first.getDay(),days=new Date(year,month+1,0).getDate(),prevDays=new Date(year,month,0).getDate();
    $("#month-label").textContent=calendarDate.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    const grid=$("#calendar-grid");grid.replaceChildren();["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(d=>grid.append(el("div","calendar-cell weekday",d)));
    for(let i=0;i<42;i++){let day,dt,muted=false;if(i<start){day=prevDays-start+i+1;dt=new Date(year,month-1,day);muted=true;}else if(i>=start+days){day=i-start-days+1;dt=new Date(year,month+1,day);muted=true;}else{day=i-start+1;dt=new Date(year,month,day);}
      const key=dateKey(dt),has=tasks.some(t=>t.date===key&&!t.done),cell=el("button",`calendar-cell${muted?" muted":""}${key===dateKey(new Date())?" today":""}${key===selectedDate?" selected":""}${has?" has-task":""}`,String(day));cell.type="button";cell.setAttribute("aria-label",dt.toDateString());cell.addEventListener("click",()=>{selectedDate=key;renderCalendar();});grid.append(cell);
    }
    const due=tasks.filter(t=>t.date===selectedDate);const detail=$("#calendar-detail");detail.replaceChildren(el("strong","",new Date(`${selectedDate}T00:00:00`).toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})));
    if(!due.length)detail.append(document.createTextNode(" — No tasks scheduled."));
    else due.forEach(t=>detail.append(el("div","",`${t.done?"✓ ":"• "}${t.title}${t.subject?" · "+t.subject:""}`)));
  }
  function render(){renderTasks();renderSubjects();renderCalendar();}
  function openEditor(task){editingId=task.id;$("#dialog-title").textContent="Edit task";$("#task-title").value=task.title;$("#task-subject").value=task.subject;$("#task-date").value=task.date;$("#task-priority").value=task.priority;dialog.showModal();}
  $("#open-task-modal").addEventListener("click",()=>{editingId=null;form.reset();$("#dialog-title").textContent="Add a task";dialog.showModal();$("#task-title").focus();});
  $("#close-modal").addEventListener("click",()=>dialog.close());$("#cancel-modal").addEventListener("click",()=>dialog.close());
  form.addEventListener("submit",e=>{e.preventDefault();const title=$("#task-title").value.trim();if(!title)return;const data={title,subject:$("#task-subject").value.trim(),date:$("#task-date").value,priority:$("#task-priority").value};if(editingId){Object.assign(tasks.find(t=>t.id===editingId),data);toast("Task updated.");}else{tasks.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),...data,done:false});toast("Task added. You've got this!");}save();render();dialog.close();form.reset();});
  $("#subject-form").addEventListener("submit",e=>{e.preventDefault();const input=$("#subject-name"),value=input.value.trim();if(!value)return;if(subjects.some(s=>s.toLowerCase()===value.toLowerCase())){toast("That subject already exists.");return;}subjects.push(value);input.value="";save();renderSubjects();toast("Subject added.");});
  ["task-filter","priority-filter"].forEach(id=>$("#"+id).addEventListener("change",renderTasks));$("#task-search").addEventListener("input",renderTasks);
  $("#clear-completed").addEventListener("click",()=>{const count=tasks.filter(t=>t.done).length;if(!count){toast("No completed tasks to clear.");return;}if(confirm(`Remove ${count} completed task(s)?`)){tasks=tasks.filter(t=>!t.done);save();render();toast("Completed tasks cleared.");}});
  $("#prev-month").addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);renderCalendar();});$("#next-month").addEventListener("click",()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);renderCalendar();});
  $("#theme-toggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("studybloom-theme",document.body.classList.contains("dark")?"dark":"light");$("#theme-toggle").textContent=document.body.classList.contains("dark")?"☀":"☾";});
  if(read("studybloom-theme","light")==="dark"){document.body.classList.add("dark");$("#theme-toggle").textContent="☀";}
  $("#export-btn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({version:2,tasks,subjects},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="studybloom-backup.json";a.click();URL.revokeObjectURL(url);toast("Your backup is ready.");});
  $("#import-file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.tasks)||!Array.isArray(data.subjects))throw new Error("Invalid backup");if(!confirm("Import this backup? It will replace your current tasks and subjects."))return;tasks=data.tasks.filter(t=>t&&typeof t.title==="string").map(t=>({id:String(t.id??Date.now()+Math.random()),title:t.title,subject:t.subject||"",date:t.date||"",priority:["High","Normal","Low"].includes(t.priority)?t.priority:"Normal",done:Boolean(t.done)}));subjects=data.subjects.filter(s=>typeof s==="string");save();render();toast("Backup imported successfully.");}catch{alert("That file is not a valid StudyBloom backup.");}finally{e.target.value="";}});
  function updateTimer(){const m=Math.floor(timerSeconds/60),s=timerSeconds%60;$("#timer-display").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;}
  $("#timer-start").addEventListener("click",()=>{if(timerInterval){clearInterval(timerInterval);timerInterval=null;$("#timer-start").textContent="Resume";$("#timer-status").textContent="Paused — take your time.";return;}$("#timer-start").textContent="Pause";$("#timer-status").textContent="Focus time. You've got this!";timerInterval=setInterval(()=>{timerSeconds--;updateTimer();if(timerSeconds<=0){clearInterval(timerInterval);timerInterval=null;$("#timer-start").textContent="Start focus";$("#timer-status").textContent="Session complete — lovely work!";toast("Focus session complete. Take a short break!");}},1000);});
  $("#timer-reset").addEventListener("click",()=>{clearInterval(timerInterval);timerInterval=null;timerSeconds=25*60;updateTimer();$("#timer-start").textContent="Start focus";$("#timer-status").textContent="Ready when you are.";});
  $("#today-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  render();updateTimer();
})();