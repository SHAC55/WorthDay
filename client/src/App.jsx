
import { BrowserRouter } from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext.jsx";
import { WorkspaceProvider } from "./contexts/WorkspaceContext.jsx";
import WorkspaceTaskProvider from "./WorkspaceTaskProvider.jsx";

import { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes.jsx";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WorkspaceProvider>
          <WorkspaceTaskProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: {
                  background: "#ffffff",
                  color: "#111111",
                  border: "1px solid #222222",
                  borderRadius: "12px",
                  fontSize: "14px",
                },
              }}
            />

            <AppRoutes />
          </WorkspaceTaskProvider>
        </WorkspaceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
