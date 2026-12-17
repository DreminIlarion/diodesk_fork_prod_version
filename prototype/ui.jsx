import { createContext, useContext, useState, useEffect } from "react";
import {
  Circle,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleDot,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  Check,
  X,
  Search,
  LoaderCircle,
  Inbox,
  CornerDownRight,
  Plus,
} from "lucide-react";
import { projects, people, priorities, states, day, code } from "./data";
export const Desk = createContext(null);
export const useDesk = () => useContext(Desk);
export function Icon({ icon: Icon, label, onClick, children, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      onClick={onClick}
      {...rest}
    >
      <Icon />
      {children}
    </button>
  );
}
export function Avatar({ u }) {
  return (
    <span className={"avatar a" + u}>
      {people[u]
        .split(" ")
        .map((s) => s[0])
        .join("")}
    </span>
  );
}
export function Status({ s }) {
  const I = [CircleDot, Circle, CirclePause, CircleDashed, CircleCheck][s];
  return (
    <span className="inline">
      <I className={"s" + s} />
      {states[s]}
    </span>
  );
}
export function Priority({ r }) {
  return (
    <span className="inline" title={priorities[r]}>
      <i className={"bars r" + r}>
        <b />
        <b />
        <b />
      </i>
      <span className="priority">{priorities[r]}</span>
    </span>
  );
}
export function Due({ t }) {
  const late = t.due < day() && t.s !== 4;
  return (
    <span
      className={"due inline " + (late ? "late" : "")}
      title={late ? "Срок прошёл" : t.due}
    >
      <CalendarDays />
      {t.due === day()
        ? "Сегодня"
        : t.due === day(1)
          ? "Завтра"
          : t.due === day(-1)
            ? "Вчера"
            : new Date(t.due + "T12:00").toLocaleDateString("ru", {
                day: "numeric",
                month: "short",
              })}
    </span>
  );
}
export function Head({ title, sub, children }) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}
export function Add({ ticket = false, p, parent }) {
  const { go } = useDesk();
  return (
    <button
      className="primary"
      onClick={() =>
        go(["new", ticket ? "ticket" : "task", p ?? 0, parent ?? ""].join("/"))
      }
    >
      <Plus />
      {parent != null ? "Подзадача" : ticket ? "Новая заявка" : "Новая задача"}
    </button>
  );
}
export function SearchBox({
  value,
  set,
  busy,
  placeholder = "Поиск",
  focus = false,
}) {
  return (
    <div className="search">
      {busy ? <LoaderCircle className="spin" /> : <Search />}
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        autoFocus={focus}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && <Icon icon={X} label="Очистить" onClick={() => set("")} />}
    </div>
  );
}
export function useDelay(value, ms = 280) {
  const [result, set] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => set(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return result;
}
export function Empty({ clear }) {
  return (
    <div className="empty">
      <Inbox />
      <h2>Ничего не найдено</h2>
      <p>Попробуйте другой запрос или измените фильтры.</p>
      {clear && (
        <button className="outline" onClick={clear}>
          Сбросить всё
        </button>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div className="skeleton" role="status" aria-label="Загрузка">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i}>
          <i />
          <i style={{ width: 32 + (i % 3) * 12 + "%" }} />
          <i />
          <i />
        </div>
      ))}
    </div>
  );
}
export function Row({ t, child = false, children }) {
  const { go } = useDesk();
  return (
    <div
      className={"row " + (child ? "child" : "")}
      onClick={(e) => {
        if (!e.target.closest("button") && !window.getSelection()?.toString())
          go("item/" + t.id);
      }}
    >
      <div className="name">
        {child && <CornerDownRight />}
        <button onClick={() => go("item/" + t.id)}>
          <strong>{t.title}</strong>
          <small>
            {code(t)}
            <i>·</i>
            {projects[t.p][1]}
          </small>
        </button>
        {children}
      </div>
      <Status s={t.s} />
      <Priority r={t.r} />
      <span className="owner inline">
        <Avatar u={t.u} />
        {people[t.u]}
      </span>
      <Due t={t} />
    </div>
  );
}
export function Rows({ items }) {
  const [fold, set] = useState([]);
  const { all } = useDesk();
  const ids = new Set(items.map((t) => t.id));
  return items
    .filter((t) => !ids.has(t.parent))
    .map((t) => {
      const kids = items.filter((k) => k.parent === t.id);
      const closed = fold.includes(t.id);
      const parent = all.find((k) => k.id === t.parent);
      return (
        <div key={t.id} className="family">
          <Row t={t}>
            {kids.length > 0 && (
              <button
                className="branch"
                aria-expanded={!closed}
                title="Подзадачи"
                onClick={() =>
                  set(closed ? fold.filter((i) => i !== t.id) : [...fold, t.id])
                }
              >
                {closed ? <ChevronRight /> : <ChevronDown />}
                {kids.length}
              </button>
            )}
            {parent && <small title={parent.title}>↳ {code(parent)}</small>}
          </Row>
          {!closed && kids.map((k) => <Row key={k.id} t={k} child />)}
        </div>
      );
    });
}
export function CheckOption({ active, label, count, click }) {
  return (
    <button className="option" aria-pressed={active} onClick={click}>
      <i>{active && <Check />}</i>
      {label}
      <small>{count}</small>
    </button>
  );
}
