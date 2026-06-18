import { Suspense } from 'react';
import { Layout, Spin } from 'antd';
import { BrowserRouter, useRoutes } from 'react-router-dom';
import './App.css';
import { NavBar } from './modules/Menu/views/NavBar';
import routes from './router';

const AppRoutes = () => {
    return useRoutes(routes);
};

/** Базовый компонент приложения с общей структурой layout/main из App.vue. */
const App = () => {
    return (
        <BrowserRouter basename={import.meta.env.VITE_CLIENT_BASE_NAME}>
            <Layout className="app-layout rounded rounded-md">
                <Layout.Content className="app-content">
                    <NavBar />
                    <div className="app-routes">
                        <Suspense
                            fallback={(
                                <div className="graph-status-wrap">
                                    <Spin description="Загружаем страницу..." />
                                </div>
                            )}
                        >
                            <AppRoutes />
                        </Suspense>
                    </div>
                </Layout.Content>
            </Layout>
        </BrowserRouter>
    );
};

export default App;
