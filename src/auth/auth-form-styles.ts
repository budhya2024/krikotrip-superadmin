type InputRightPadding = 'pr-3' | 'pr-10';

export const authInputClass = (hasError: boolean, rightPadding: InputRightPadding = 'pr-3') =>
  `w-full pl-9 ${rightPadding} py-2.5 text-sm rounded-[4px] border outline-none transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 disabled:opacity-60 ${
    hasError
      ? 'border-rose-300 dark:border-rose-700 focus:border-rose-500'
      : 'border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500'
  }`;

export const authSubmitButtonClass =
  'w-full flex justify-center items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-[4px] bg-blue-600 hover:bg-blue-700 text-white shadow-xs disabled:opacity-60 transition-colors cursor-pointer';

export const authTextButtonClass =
  'text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer';
