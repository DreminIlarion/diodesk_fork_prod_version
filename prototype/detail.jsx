import { useState } from "react";
import {
  Pencil,
  ArrowLeft,
  Check,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";
import { useDesk, Avatar, Status, Due, Priority, Head, Add, Rows } from "./ui";
import { projects, people, states, priorities, code, day } from "./data";
export function Detail({ item, edit }) {
  const { all, page, go, save, back } = useDesk();
  const [t, set] = useState(
    item || {
      title: "",
      description: "",
      p: +page[2] || 0,
      u: 0,
      r: 1,
      s: 1,
      due: day(3),
      ticket: page[1] === "ticket",
      parent: page[3] ? +page[3] : undefined,
    },
  );
  const [pending, setPending] = useState(false);
  const parent = all.find((k) => k.id === t.parent);
  const kids = item ? all.filter((k) => k.parent === item.id) : [];
  const patch = (data) => set({ ...t, ...data });
  function submit(e) {
    e.preventDefault();
    if (!t.title.trim() || pending) return;
    setPending(true);
    setTimeout(() => {
      save(
        {
          ...t,
          title: t.title.trim(),
          id: t.id ?? Math.max(...all.map((k) => k.id)) + 1,
        },
        true,
      );
    }, 400);
  }
  const fields = [
    [
      "p",
      "Проект",
      projects.map((p) => p[1]),
      <button onClick={() => go("project/" + t.p)}>
        {projects[t.p][1]}
        <ArrowUpRight />
      </button>,
    ],
    ["s", "Статус", states, <Status s={t.s} />],
    ["r", "Приоритет", priorities, <Priority r={t.r} />],
    [
      "u",
      "Исполнитель",
      people,
      <span className="inline">
        <Avatar u={t.u} />
        {people[t.u]}
      </span>,
    ],
    ["due", "Срок", null, <Due t={t} />],
  ];
  return (
    <form onSubmit={submit}>
      <button className="back" type="button" onClick={back}>
        <ArrowLeft />
        Назад
      </button>
      <Head
        title={
          edit
            ? item
              ? "Редактирование"
              : t.ticket
                ? "Новая заявка"
                : parent
                  ? "Новая подзадача"
                  : "Новая задача"
            : t.title
        }
        sub={item ? code(t) : null}
      >
        {edit ? (
          <div className="actions">
            <button type="button" onClick={back}>
              Отмена
            </button>
            <button className="primary" disabled={!t.title.trim() || pending}>
              {pending ? <LoaderCircle className="spin" /> : <Check />}
              {pending ? "Сохранение…" : item ? "Сохранить" : "Создать"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="outline"
            onClick={() => go("edit/" + t.id)}
          >
            <Pencil />
            Изменить
          </button>
        )}
      </Head>
      <div className="detail">
        <div>
          {parent && (
            <button
              type="button"
              className="back"
              onClick={() => go("item/" + parent.id)}
            >
              ↳ {code(parent)} · {parent.title}
            </button>
          )}
          {edit ? (
            <>
              <label>
                Название
                <input
                  autoFocus
                  required
                  value={t.title}
                  placeholder="Что нужно сделать?"
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              <label>
                Описание
                <textarea
                  value={t.description}
                  placeholder="Добавьте контекст и ожидаемый результат"
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </label>
            </>
          ) : (
            <>
              <h2>Описание</h2>
              <p className="desc">{t.description || "Описание не добавлено"}</p>
              {!t.ticket && (
                <div className="part">
                  <div className="between">
                    <h2>Подзадачи · {kids.length}</h2>
                    <Add p={t.p} parent={t.id} />
                  </div>
                  {kids.map((k) => (
                    <button
                      type="button"
                      className="kid"
                      key={k.id}
                      onClick={() => go("item/" + k.id)}
                    >
                      {k.title}
                      <Status s={k.s} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <aside className="panel">
          <h2>Параметры</h2>
          {fields.map(([key, label, options, view]) => (
            <label key={key}>
              {label}
              {edit ? (
                options ? (
                  <select
                    disabled={key === "p" && !!(parent || kids.length)}
                    value={t[key]}
                    onChange={(e) => patch({ [key]: +e.target.value })}
                  >
                    {options.map((opt, i) => (
                      <option value={i} key={i}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="date"
                    required
                    value={t.due}
                    onChange={(e) => patch({ due: e.target.value })}
                  />
                )
              ) : (
                <div>{view}</div>
              )}
            </label>
          ))}
        </aside>
      </div>
    </form>
  );
}
