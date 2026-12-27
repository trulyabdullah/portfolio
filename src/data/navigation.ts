export const pages = {
  home: { file: 'index.html', title: 'Abdullah Ansari — Full-stack developer' },
  missing: { file: '404.html', title: 'Page not found — Abdullah Ansari' },
  remote: { file: 'remote/index.html', title: 'Pocket Remote — Abdullah Ansari' },
};

export const navigation = [
  { label: 'Home', href: '/' },
  { label: 'Work', href: '/#work' },
  { label: 'About', href: '/#about' },
] as const;
