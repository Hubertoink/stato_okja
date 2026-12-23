import { useEffect, useRef } from 'react';
import { animateLogin } from '@/lib/loginField';
import grainUrl from '@/assets/login-grain.png';

export default function LoginBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) return animateLogin(ref.current, grainUrl);
  }, []);

  return <canvas ref={ref} className="login-fluid-background" aria-hidden="true" />;
}
