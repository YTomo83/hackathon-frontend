
import { signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { fireAuth } from "../../firebase";

export const LoginForm = () => {
  // Googleでログインする
  const signInWithGoogle = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(fireAuth, provider)
      .then((res) => {
        const user = res.user;
        alert("ログインユーザー: " + user.displayName);
      })
      .catch((err) => {
        const errorMessage = err.message;
        alert(errorMessage);
      });
  };

  // ログアウトする
  const signOutWithGoogle = () => {
    signOut(fireAuth)
      .then(() => {
        alert("ログアウトしました");
      })
      .catch((err) => {
        alert(err);
      });
  };

  return (
    <div>
      <button onClick={signInWithGoogle}>Googleでログイン</button>
      <button onClick={signOutWithGoogle}>ログアウト</button>
    </div>
  );
};