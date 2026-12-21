import { Route, Routes } from "react-router-dom";
import { Contact } from "./pages/Contact";
import { Contacts } from "./pages/Contacts";
import { Dashboard } from "./pages/Dashboard";
import { Deal } from "./pages/Deal";
import { Deals } from "./pages/Deals";
import { Organization } from "./pages/Organization";
import { Organizations } from "./pages/Organizations";
import { Pipeline } from "./pages/Pipeline";
import { Topbar } from "./ui/Topbar";

export default function App() {
  return (
    <div className="app">
      <Topbar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/organizations/:id" element={<Organization />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/:id" element={<Contact />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="/deals/:id" element={<Deal />} />
        <Route path="/pipeline" element={<Pipeline />} />
      </Routes>
    </div>
  );
}
