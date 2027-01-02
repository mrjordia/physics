import AppContainer from './app-container';

const root = document.getElementById('app-root');
if (!root) {
    throw new Error('未找到 #app-root 容器');
}

const container = new AppContainer();
root.appendChild(container.body);
