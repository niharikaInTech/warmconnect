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
  new Promise((ok, no) => {
    const username = crypto.randomUUID();
    pool.signUp(username, password, [new CognitoUserAttribute({ Name: "email", Value: email })], [],
      (err) => (err ? no(err) : ok(username)));
  });

export const confirm = (username, code) =>
  new Promise((ok, no) => userFor(username).confirmRegistration(code, true, done(ok, no)));

export const signIn = (email, password) =>
  new Promise((ok, no) =>
    userFor(email).authenticateUser(new AuthenticationDetails({ Username: email, Password: password }),
      { onSuccess: ok, onFailure: no }));

export const signOut = () => pool?.getCurrentUser()?.signOut();
