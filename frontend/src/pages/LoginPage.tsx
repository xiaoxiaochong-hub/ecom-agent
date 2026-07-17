import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { LogIn } from "lucide-react";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple demo login — in production, call auth API
    login("demo-token", "operator", username || "运营");
    navigate("/admin");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary-500 flex items-center justify-center mx-auto mb-3">
            <span className="text-white text-lg font-bold">夕</span>
          </div>
          <h1 className="text-xl font-bold text-surface-800 font-display">小夕管理后台</h1>
          <p className="text-sm text-surface-400 mt-1">登录以管理系统</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-surface-200 p-6 space-y-4 shadow-sm">
          <div>
            <label className="text-xs font-medium text-surface-500">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-surface-200
                         focus:outline-none focus:border-primary-300 focus:ring-1 focus:ring-primary-200"
              placeholder="admin"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-surface-500">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-3 py-2 text-sm rounded-lg border border-surface-200
                         focus:outline-none focus:border-primary-300 focus:ring-1 focus:ring-primary-200"
              placeholder="••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg
                       bg-primary-500 text-white text-sm font-medium
                       hover:bg-primary-600 active:bg-primary-700 transition-colors"
          >
            <LogIn size={16} />
            登录
          </button>
        </form>
      </div>
    </div>
  );
}
