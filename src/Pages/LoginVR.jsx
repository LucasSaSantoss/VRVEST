import { useState, useEffect, useRef } from "react";
import { loginUsuario } from "../services/api";
import "./LoginVR.css";

function Particulas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    let animationFrame;
    let particulas = [];
    let largura = 0;
    let altura = 0;

    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const redimensionar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      largura = window.innerWidth;
      altura = window.innerHeight;

      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      canvas.style.width = `${largura}px`;
      canvas.style.height = `${altura}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const quantidade = Math.min(
        90,
        Math.max(35, Math.floor((largura * altura) / 16000)),
      );

      particulas = Array.from({ length: quantidade }, () => ({
        x: Math.random() * largura,
        y: Math.random() * altura,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        raio: Math.random() * 1.8 + 0.6,
      }));
    };

    const desenhar = () => {
      ctx.clearRect(0, 0, largura, altura);

      particulas.forEach((p) => {
        if (!reduzirMovimento) {
          p.x += p.vx;
          p.y += p.vy;
        }

        if (p.x < 0 || p.x > largura) p.vx *= -1;
        if (p.y < 0 || p.y > altura) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.raio, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(160, 225, 255, 0.75)";
        ctx.fill();
      });

      // Conexões entre partículas próximas
      for (let i = 0; i < particulas.length; i++) {
        for (let j = i + 1; j < particulas.length; j++) {
          const dx = particulas[i].x - particulas[j].x;
          const dy = particulas[i].y - particulas[j].y;
          const distancia = Math.sqrt(dx * dx + dy * dy);

          if (distancia < 125) {
            ctx.beginPath();
            ctx.moveTo(particulas[i].x, particulas[i].y);
            ctx.lineTo(particulas[j].x, particulas[j].y);

            ctx.strokeStyle = `rgba(130, 210, 255, ${
              0.16 * (1 - distancia / 125)
            })`;

            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      if (!reduzirMovimento) {
        animationFrame = requestAnimationFrame(desenhar);
      }
    };

    redimensionar();
    desenhar();

    window.addEventListener("resize", redimensionar);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", redimensionar);
    };
  }, []);

  return <canvas ref={canvasRef} className="particulas-canvas" />;
}

export default function LoginVR() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (carregando) return;

    setError("");
    setCarregando(true);

    try {
      const res = await loginUsuario({ email, password });

      if (res.success) {
        localStorage.setItem("token", res.token);
        window.location.href = "/dashboard";
      } else {
        setError(res.message || "Usuário ou senha incorretos.");
      }
    } catch (err) {
      setError(
        "Não foi possível realizar o login. Verifique sua conexão e tente novamente.",
      );
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="login-container">
      {/* FUNDO ANIMADO */}
      <div className="background-effects">
        <div className="gradient-orb orb-one" />
        <div className="gradient-orb orb-two" />
        <div className="gradient-orb orb-three" />
      </div>

      {/* PARTICULAS */}
      <Particulas />

      {/* CARTÃO DE LOGIN */}
      <section className="login-card">
        {/* LOGOTIPOS */}
        <div className="login-logos">
          <img
            src="https://vrdocs.hmas.com.br/images/Logo_Viva-Rio.png"
            alt="Viva Rio"
            className="logo-viva-rio"
          />

          <div className="logo-divider" />

          <img
            src="https://vrdocs.hmas.com.br/images/AlbertSchweitzer_Branco.png"
            alt="Hospital Municipal Albert Schweitzer"
            className="logo-hospital"
          />
        </div>

        {/* IDENTIDADE */}
        <div className="login-heading">
          <h1>e - Vestuário</h1>

          <p>Sistema de Gerenciamento de Vestuário</p>

          {/* <span className="login-version">AMBIENTE INSTITUCIONAL</span> */}
        </div>

        {/* FORMULÁRIO */}
        <form onSubmit={handleLogin} className="login-form">
          <div className="form-heading">
            <h2>Bem-vindo!</h2>
            <p>Entre com suas credenciais para continuar.</p>
          </div>

          {/* EMAIL */}
          <div className="login-field">
            <label htmlFor="email">E-mail</label>

            <div className="input-wrapper">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@vivario.org.br"
                autoComplete="username"
                required
              />
            </div>
          </div>

          {/* SENHA */}
          <div className="login-field">
            <label htmlFor="password">Senha</label>

            <div className="input-wrapper">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>

              <input
                id="password"
                type={mostrarSenha ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="toggle-password"
                onClick={() => setMostrarSenha(!mostrarSenha)}
                aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {mostrarSenha ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>

          {/* ERRO */}
          {error && (
            <div className="login-error" role="alert">
              <span>!</span>
              {error}
            </div>
          )}

          {/* BOTÃO */}
          <button type="submit" className="login-button" disabled={carregando}>
            {carregando ? (
              <>
                <span className="loading-spinner" />
                Entrando...
              </>
            ) : (
              "Entrar"
            )}
          </button>
        </form>

        {/* RODAPÉ */}
        <footer className="login-footer">
          <span>Viva Rio</span>
          <span className="footer-dot">•</span>
          <span>Hospital Municipal Albert Schweitzer</span>
        </footer>
      </section>

      <div className="background-caption">SISTEMA DE GESTÃO INSTITUCIONAL</div>
    </main>
  );
}
