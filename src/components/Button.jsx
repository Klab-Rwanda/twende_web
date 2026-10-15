

const Button = ({buttonText,onClick}) =>{

    return(
        <button className="bg-red-600 hover:bg-red-900 font-thin text-white rounded-2xl items-center justify-center px-5 py-1" onClick={onClick}>{buttonText}</button>
    );
}
export default Button