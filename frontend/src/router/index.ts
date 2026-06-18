import React, { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';
import { Navigate } from 'react-router-dom';

const Welcome = lazy(async () => {
    const module = await import('../views/Welcome');
    return { default: module.Welcome };
});

const Login = lazy(async () => {
    const module = await import('../modules/User/views/Login');
    return { default: module.Login };
});

const Graph = lazy(async () => {
    const module = await import('../modules/Editor/views/Graph');
    return { default: module.Graph };
});

const Dashboard = lazy(async () => {
    const module = await import('../modules/Dashboard/views/Dashboard');
    return { default: module.Dashboard };
});

const SignIn = lazy(async () => {
    const module = await import('../modules/User/views/SignIn');
    return { default: module.SignIn };
});

const routes: RouteObject[] = [
    {
        path: '/',
        element: React.createElement(Welcome)
    },
    {
        path: '/login',
        element: React.createElement(Login)
    },
    {
        path: '/dashboard',
        element: React.createElement(Dashboard)
    },
    {
        path: '/graph',
        element: React.createElement(Graph)
    },
    {
        path: '/graph/:projectId',
        element: React.createElement(Graph)
    },
    {
        path: '/sign-in',
        element: React.createElement(SignIn)
    },
    {
        path: '*',
        element: React.createElement(Navigate, { replace: true, to: '/' })
    }
];

export default routes;
