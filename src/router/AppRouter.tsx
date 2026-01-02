import { BrowserRouter, Routes, Route } from "react-router-dom";
import { FundsConsole } from "@/features/funds";

const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FundsConsole />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
