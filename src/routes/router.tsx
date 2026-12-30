import { createBrowserRouter } from 'react-router';
import { App } from '../App.tsx';
import { SetupGuard } from '../components/SetupGuard/SetupGuard.tsx';
import { About } from '../pages/About.tsx';
import { Contact } from '../pages/Contact.tsx';
import { CreateAccount } from '../pages/CreateAccount/CreateAccount.tsx';
import { CREATE_ACCOUNT_SETUP_ROUTE } from '../pages/CreateAccountSetup/createAccountSetupRoute.tsx';
import { ErrorPage } from '../pages/ErrorPage.tsx';
import { ForgotPassword } from '../pages/ForgotPassword/ForgotPassword.tsx';
import { Home } from '../pages/Home/Home.tsx';
import { NotFound } from '../pages/NotFound.tsx';
import { Portal } from '../pages/Portal/Portal.tsx';
import { Privacy } from '../pages/Privacy.tsx';
import { ResetPassword } from '../pages/ResetPassword/ResetPassword.tsx';
import { SignIn } from '../pages/SignIn/SignIn.tsx';
import { SignInVerify } from '../pages/SignInVerify/SignInVerify.tsx';
import { SignOut } from '../pages/SignOut.tsx';
import { Terms } from '../pages/Terms.tsx';
import { PATHS } from './paths.ts';

export const router = createBrowserRouter(
  [
    {
      path: PATHS.home,
      element: <App />,
      errorElement: <ErrorPage />,
      children: [
        { index: true, element: <Home /> },
        { path: PATHS.aboutUs, element: <About /> },
        { path: PATHS.contactUs, element: <Contact /> },
        { path: PATHS.createAccount, element: <CreateAccount /> },
        { children: [CREATE_ACCOUNT_SETUP_ROUTE], element: <SetupGuard /> },
        { path: PATHS.forgotPassword, element: <ForgotPassword /> },
        { path: PATHS.portal, element: <Portal /> },
        { path: PATHS.resetPassword, element: <ResetPassword /> },
        { path: PATHS.signIn, element: <SignIn /> },
        { path: PATHS.signInVerify, element: <SignInVerify /> },
        { path: PATHS.signOut, element: <SignOut /> },
        { path: PATHS.terms, element: <Terms /> },
        { path: PATHS.privacy, element: <Privacy /> },
        { path: '*', element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
