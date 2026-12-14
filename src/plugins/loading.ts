/** 应用入口已执行，接下来等待插件和初始路由就绪。 */
export function updateLoading(message: string) {
  const status = document.querySelector('#app-loading span');
  if (!status) return;

  status.textContent = message;
  if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    status.animate?.(
      [
        { opacity: 0.55, transform: 'translateY(3px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ],
      {
        duration: 200,
        easing: 'ease-out'
      }
    );
  }
}

/** 页面挂载后淡出首屏，不阻塞应用交互。 */
export function finishLoading() {
  const loading = document.getElementById('app-loading');
  if (!loading) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !loading.animate) {
    loading.remove();
    return;
  }

  const fade = loading.animate(
    [
      { opacity: 1, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(1.04)' }
    ],
    { duration: 220, easing: 'ease-out', fill: 'forwards' }
  );
  const remove = () => loading.remove();
  fade.addEventListener('finish', remove);
  fade.addEventListener('cancel', remove);
}
