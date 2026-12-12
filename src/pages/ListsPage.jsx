// Mobil: seznamy (nákup, domácnost, ...)
// ListItemForm = přidání položky ze spodního panelu (tlačítko +).
import { useState } from "react";
import * as api from "../api.js";
import { useLive } from "../lib/useLive.js";
import { Card, CheckMark, DeleteButton, Empty, useConfirm } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";

export default function ListsPage() {
  const [data, reload] = useLive(
    async () => ({ lists: await api.getLists(), items: await api.getListItems() }),
    ["lists", "list_items"]
  );
  const [selectedId, setSelectedId] = useState(null);
  const [newItem, setNewItem] = useState("");
  const [newList, setNewList] = useState("");
  const confirm = useConfirm();

  if (!data) return <p className="loading">Načítám…</p>;

  const list = data.lists.find((l) => l.id === selectedId) || data.lists[0];
  const items = list ? data.items.filter((i) => i.list_id === list.id) : [];
  const openItems = items.filter((i) => !i.done);
  const doneItems = items.filter((i) => i.done);

  async function addItem(e) {
    e.preventDefault();
    await api.addListItem(list.id, newItem.trim());
    setNewItem("");
    reload();
  }

  async function addList(e) {
    e.preventDefault();
    await api.addList(newList.trim(), "📝"); // emoji zůstává v datech, v aplikaci se neukazuje
    setNewList("");
    reload();
  }

  async function removeList() {
    if (!(await confirm(`Smazat seznam „${list.name}“ i se všemi položkami?`))) return;
    await api.deleteList(list.id);
    setSelectedId(null);
    reload();
  }

  return (
    <>
      <div className="chips">
        {data.lists.map((l, i) => (
          <button key={l.id} className={list && l.id === list.id ? "active" : ""} onClick={() => setSelectedId(l.id)}>
            {i === 0 && <Icon name="nakup" size={16} />} {l.name}
          </button>
        ))}
      </div>

      {list && (
        <Card title={list.name} action={<button className="link danger" onClick={removeList}>Smazat seznam</button>}>
          <form className="inline-form" onSubmit={addItem}>
            <input placeholder="Přidat položku…" value={newItem} onChange={(e) => setNewItem(e.target.value)} required />
            <button className="primary icon-only" aria-label="Přidat položku"><Icon name="pridat" size={20} /></button>
          </form>

          {openItems.length === 0 && <Empty>Seznam je prázdný</Empty>}
          {openItems.map((item) => (
            <ListItem key={item.id} item={item} onChange={reload} />
          ))}

          {doneItems.length > 0 && (
            <>
              <div className="card-head small">
                <h3>Hotovo ({doneItems.length})</h3>
                <button className="link" onClick={async () => (await confirm(`Smazat ${doneItems.length} hotové položky ze seznamu „${list.name}“?`)) && api.deleteDoneItems(list.id).then(reload)}>Smazat hotové</button>
              </div>
              {doneItems.map((item) => (
                <ListItem key={item.id} item={item} onChange={reload} />
              ))}
            </>
          )}
        </Card>
      )}

      <Card title="Nový seznam">
        <form className="inline-form" onSubmit={addList}>
          <input placeholder="Např. Dárky, Na chatu…" value={newList} onChange={(e) => setNewList(e.target.value)} required />
          <button className="primary icon-only" aria-label="Přidat seznam"><Icon name="pridat" size={20} /></button>
        </form>
      </Card>
    </>
  );
}

function ListItem({ item, onChange }) {
  return (
    <div className={"row" + (item.done ? " done" : "")}>
      <button
        className="checkbox"
        aria-label={item.done ? "Vrátit" : "Hotovo"}
        onClick={() => api.setListItemDone(item.id, !item.done).then(onChange)}
      >
        {item.done && <CheckMark />}
      </button>
      <span className="grow">{item.text}</span>
      <DeleteButton label={`Smazat ${item.text}`} onClick={() => api.deleteListItem(item.id).then(onChange)} />
    </div>
  );
}

// Přidání položky do vybraného seznamu (ve spodním panelu)
export function ListItemForm({ onSaved }) {
  const [lists] = useLive(api.getLists, ["lists"]);
  const [listId, setListId] = useState("");
  const [text, setText] = useState("");

  if (!lists) return <p className="loading">Načítám…</p>;
  if (lists.length === 0) return <Empty>Nejdřív si v Seznamech založ seznam.</Empty>;

  async function handleSubmit(e) {
    e.preventDefault();
    await api.addListItem(listId || lists[0].id, text.trim());
    onSaved();
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Co koupit?" value={text} onChange={(e) => setText(e.target.value)} required autoFocus />
      <select value={listId || lists[0].id} onChange={(e) => setListId(e.target.value)} aria-label="Seznam">
        {lists.map((l) => (
          <option key={l.id} value={l.id}>{l.name}</option>
        ))}
      </select>
      <button className="primary">Přidat do seznamu</button>
    </form>
  );
}
