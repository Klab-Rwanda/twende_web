

const Button = ({buttonText,onClick}) =>{

    return(
        <button className="bg-red-500 hover:bg-red-900 font-thin text-white rounded-2xl flex items-center justify-center px-6 py-1" onClick={onClick}>{buttonText}</button>
    );
}
export default Button