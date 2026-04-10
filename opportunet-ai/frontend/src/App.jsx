import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainPage from "./pages/MainPage";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Hackathons from "./pages/Hackathons";
import Peers from "./pages/Peers";
import Workshops from "./pages/Workshops";
import Internships from "./pages/Internships";
import SavedHackathons from "./pages/SavedHackathons";
import SavedInternships from "./pages/SavedInternships";
import SavedWorkshops from "./pages/SavedWorkshops";
import Chat from "./pages/Chat";
import Test from "./pages/Test";
import ProfileSetup from "./pages/ProfileSetup";



function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile-setup" element={<ProfileSetup />} />
        <Route path="/hackathons" element={<Hackathons />} />
        <Route path="/peers" element={<Peers />} />
        <Route path="/workshops" element={<Workshops />} />
        <Route path="/internships" element={<Internships />} />
        <Route path="/saved/hackathons" element={<SavedHackathons />} />
        <Route path="/saved/internships" element={<SavedInternships />} />
        <Route path="/saved/workshops" element={<SavedWorkshops />} />

        <Route path="/chat" element={<Chat />} />



      </Routes>
    </BrowserRouter>
  );
}

export default App;
