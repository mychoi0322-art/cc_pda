import { useEffect, useMemo, useState } from "react";
import { getMe, login, logout } from "./authApi";
import { clearAuthState, loadAuthState, saveAuthState } from "./authStorage";
import { fetchListScreenData, toListRows } from "./listApi";
import { getRoleMenuItem, isRolePathAllowed, roleConfig } from "./roleRoutes";
import "./App.css";

const initialForm = {
  email: "",
  password: ""
};

function getCurrentPath() {
  return window.location.pathname;
}

function navigate(path, replace = false) {
  if (window.location.pathname === path) {
    return;
  }

  const method = replace ? "replaceState" : "pushState";
  window.history[method](null, "", path);
}

const listViewCopy = {
  branches: {
    title: "지사 목록",
    columns: ["지사명", "지역", "담당자", "상태"],
    emptyText: "지사 목록 데이터 연결 전입니다."
  },
  users: {
    title: "사용자 목록",
    columns: ["이름", "이메일", "역할", "상태"],
    emptyText: "사용자 목록 데이터 연결 전입니다."
  },
  projects: {
    title: "공사/점포 목록",
    columns: ["점포명", "지사", "공사 종류", "진행 상태"],
    emptyText: "공사/점포 목록 데이터 연결 전입니다."
  },
  schedules: {
    title: "일정 목록",
    columns: ["일정명", "점포", "기간", "상태"],
    emptyText: "일정 목록 데이터 연결 전입니다."
  },
  my_schedules: {
    title: "내 일정",
    columns: ["일정명", "점포", "기간", "확인 상태"],
    emptyText: "내 일정 데이터 연결 전입니다."
  }
};

function DashboardHome({ currentRole, currentUser, roleLabel }) {
  return (
    <section className="account-panel" aria-label="내 계정 정보">
      <p className="route-label">{currentRole?.path}</p>
      <h2>{roleLabel || "역할 미지정"} 기본 화면</h2>
      <p className="dashboard-copy">
        로그인한 계정의 역할에 따라 이 화면으로 진입합니다. 왼쪽 메뉴에서 목록 화면 뼈대를 확인할 수 있습니다.
      </p>
      <dl>
        <div>
          <dt>이름</dt>
          <dd>{currentUser.name}</dd>
        </div>
        <div>
          <dt>이메일</dt>
          <dd>{currentUser.email}</dd>
        </div>
        <div>
          <dt>역할</dt>
          <dd>{roleLabel}</dd>
        </div>
        <div>
          <dt>상태</dt>
          <dd>{currentUser.status}</dd>
        </div>
      </dl>
    </section>
  );
}

function ListSkeleton({ menuItem, currentRole, rows, status, error }) {
  const viewCopy = listViewCopy[menuItem.view];

  return (
    <section className="list-panel" aria-label={viewCopy.title}>
      <div className="list-header">
        <div>
          <p className="route-label">{menuItem.path}</p>
          <h2>{viewCopy.title}</h2>
        </div>
        <button type="button" disabled>
          새로 만들기
        </button>
      </div>
      <div className="table-shell" role="table" aria-label={`${currentRole.label} ${viewCopy.title}`}>
        <div className="table-row table-row--head" role="row">
          {viewCopy.columns.map((column) => (
            <span role="columnheader" key={column}>
              {column}
            </span>
          ))}
        </div>
        {status === "loading" ? (
          <div className="empty-state" role="row">
            <p>목록을 불러오는 중입니다.</p>
          </div>
        ) : error ? (
          <div className="empty-state empty-state--error" role="row">
            <p>{error}</p>
          </div>
        ) : rows.length ? (
          rows.map((row, rowIndex) => (
            <div className="table-row" role="row" key={`${menuItem.path}-${rowIndex}`}>
              {row.map((cell, cellIndex) => (
                <span role="cell" key={`${menuItem.path}-${rowIndex}-${cellIndex}`}>
                  {cell}
                </span>
              ))}
            </div>
          ))
        ) : (
          <div className="empty-state" role="row">
            <p>{viewCopy.emptyText}</p>
          </div>
        )}
      </div>
    </section>
  );
}

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [authState, setAuthState] = useState(() => loadAuthState());
  const [currentUser, setCurrentUser] = useState(authState?.user ?? null);
  const [currentPath, setCurrentPath] = useState(() => getCurrentPath());
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const [listState, setListState] = useState({ status: "idle", error: "", rows: [] });

  const isAuthenticated = Boolean(authState?.accessToken && currentUser);
  const currentRole = currentUser ? roleConfig[currentUser.role] : null;
  const currentMenuItem = currentUser ? getRoleMenuItem(currentUser.role, currentPath) : null;
  const roleLabel = useMemo(() => currentRole?.label ?? currentUser?.role ?? "", [currentRole, currentUser]);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(getCurrentPath());
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!authState?.accessToken) {
      return;
    }

    let isActive = true;
    setStatus("checking");

    getMe(authState.accessToken)
      .then(({ user }) => {
        if (!isActive) {
          return;
        }

        setCurrentUser(user);
        setAuthState((previous) => {
          const next = { ...previous, user };
          saveAuthState(next);
          return next;
        });
        const roleHome = roleConfig[user.role]?.path;
        if (roleHome && !isRolePathAllowed(user.role, getCurrentPath())) {
          navigate(roleHome, true);
          setCurrentPath(roleHome);
        }
        setMessage("");
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }

        clearAuthState();
        setAuthState(null);
        setCurrentUser(null);
        setMessage(error.message);
      })
      .finally(() => {
        if (isActive) {
          setStatus("idle");
        }
      });

    return () => {
      isActive = false;
    };
  }, [authState?.accessToken]);

  useEffect(() => {
    if (!isAuthenticated || !currentRole) {
      return;
    }

    if (!isRolePathAllowed(currentUser.role, currentPath)) {
      navigate(currentRole.path, true);
      setCurrentPath(currentRole.path);
    }
  }, [currentPath, currentRole, currentUser?.role, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !currentMenuItem || !authState?.accessToken) {
      setListState({ status: "idle", error: "", rows: [] });
      return;
    }

    let isActive = true;
    setListState({ status: "loading", error: "", rows: [] });

    fetchListScreenData(currentMenuItem.view, authState.accessToken)
      .then((items) => {
        if (!isActive) {
          return;
        }

        setListState({
          status: "idle",
          error: "",
          rows: toListRows(currentMenuItem.view, items)
        });
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }

        setListState({
          status: "idle",
          error: error.message,
          rows: []
        });
      });

    return () => {
      isActive = false;
    };
  }, [authState?.accessToken, currentMenuItem, isAuthenticated]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const result = await login(form);
      const nextAuthState = {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        tokenType: result.tokenType,
        expiresIn: result.expiresIn,
        user: result.user
      };

      saveAuthState(nextAuthState);
      setAuthState(nextAuthState);
      setCurrentUser(result.user);
      const roleHome = roleConfig[result.user.role]?.path ?? "/";
      navigate(roleHome);
      setCurrentPath(roleHome);
      setForm(initialForm);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setStatus("idle");
    }
  };

  const handleLogout = async () => {
    setStatus("submitting");
    setMessage("");

    try {
      await logout(authState?.refreshToken);
    } catch (error) {
      setMessage(error.message);
    } finally {
      clearAuthState();
      setAuthState(null);
      setCurrentUser(null);
      navigate("/", true);
      setCurrentPath("/");
      setStatus("idle");
    }
  };

  const handleNavigate = (path) => {
    if (!path) {
      return;
    }

    navigate(path);
    setCurrentPath(path);
  };

  return (
    <main className={isAuthenticated ? "app-shell app-shell--dashboard" : "app-shell"}>
      <section className={isAuthenticated ? "dashboard-panel" : "login-panel"} aria-labelledby="app-title">
        <div className="panel-header">
          <div>
            <p className="eyebrow">cc_pda MVP</p>
            <h1 id="app-title">{isAuthenticated ? currentRole?.title : "공사 일정관리 서비스"}</h1>
            <p className="summary">
              {isAuthenticated
                ? "역할별 기본 화면 진입과 메뉴만 연결된 상태입니다."
                : "백엔드 로그인 API와 연결된 기본 로그인 화면입니다."}
            </p>
          </div>
          {isAuthenticated ? (
            <button
              className="secondary-button"
              type="button"
              onClick={handleLogout}
              disabled={status === "submitting"}
            >
              로그아웃
            </button>
          ) : null}
        </div>

        {message ? <p className="alert">{message}</p> : null}

        {isAuthenticated ? (
          <div className="dashboard-layout">
            <nav className="role-menu" aria-label="역할 메뉴">
              <button
                className={currentPath === currentRole?.path ? "menu-item menu-item--active" : "menu-item"}
                type="button"
                onClick={() => handleNavigate(currentRole?.path)}
              >
                홈
              </button>
              {currentRole?.menuItems.map((item) => (
                <button
                  className={currentPath === item.path ? "menu-item menu-item--active" : "menu-item"}
                  type="button"
                  key={item.path}
                  onClick={() => handleNavigate(item.path)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            {currentMenuItem ? (
              <ListSkeleton
                menuItem={currentMenuItem}
                currentRole={currentRole}
                rows={listState.rows}
                status={listState.status}
                error={listState.error}
              />
            ) : (
              <DashboardHome currentRole={currentRole} currentUser={currentUser} roleLabel={roleLabel} />
            )}
          </div>
        ) : (
          <form className="login-form" onSubmit={handleLogin}>
            <label>
              이메일
              <input
                autoComplete="email"
                name="email"
                onChange={updateField}
                required
                type="email"
                value={form.email}
              />
            </label>
            <label>
              비밀번호
              <input
                autoComplete="current-password"
                name="password"
                onChange={updateField}
                required
                type="password"
                value={form.password}
              />
            </label>
            <button type="submit" disabled={status === "submitting" || status === "checking"}>
              {status === "submitting" ? "로그인 중" : "로그인"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
