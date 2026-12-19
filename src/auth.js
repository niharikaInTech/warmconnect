import { CognitoUserPool, CognitoUser, AuthenticationDetails, CognitoUserAttribute } from "amazon-cognito-identity-js";

const UserPoolId = import.meta.env.VITE_COGNITO_POOL_ID;
const ClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
export const configured = Boolean(UserPoolId && ClientId && !UserPoolId.includes("xxxx"));
const pool = configured ? new CognitoUserPool({ UserPoolId, ClientId }) : null;
const userFor = (email) => new CognitoUser({ Username: email, Pool: pool });
const done = (resolve, reject) => (err, result) => (err ? reject(err) : resolve(result));

export const signedInEmail = () =>
  new Promise((resolve) => {
    const user = pool?.getCurrentUser();
    if (!user) return resolve(null);
    user.getSession((err, session) => resolve(!err && session?.isValid() ? user.getUsername() : null));
  });

export const signUp = (email, password) =>
  new Promise((ok, no) =>
    pool.signUp(email, password, [new CognitoUserAttribute({ Name: "email", Value: email })], [], done(ok, no)));

export const confirm = (email, code) =>
  new Promise((ok, no) => userFor(email).confirmRegistration(code, true, done(ok, no)));

export const signIn = (email, password) =>
  new Promise((ok, no) =>
    userFor(email).authenticateUser(new AuthenticationDetails({ Username: email, Password: password }),
      { onSuccess: ok, onFailure: no }));

export const signOut = () => pool?.getCurrentUser()?.signOut();
