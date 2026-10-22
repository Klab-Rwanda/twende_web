

const Button = ({ buttonText, onClick, disabled = false, className = "" }) => {
    return (
        <button
            disabled={disabled}
            className={`bg-red-500 hover:bg-red-900 disabled:opacity-50 disabled:cursor-not-allowed font-thin text-white rounded-2xl flex items-center justify-center px-6 py-1 transition cursor-pointer ${className}`}
            onClick={onClick}
        >
            {buttonText}
        </button>
    );
};
export default Button;