"use client";

import React from 'react'
import { Plus_Jakarta_Sans } from 'next/font/google'
import Link from 'next/link'
import { IoMdArrowDown, IoMdArrowForward } from 'react-icons/io'

const jakarta = Plus_Jakarta_Sans({
    subsets: ['latin']
})

const success = [
    {
        id: 1,
        tag: "Discovery",
        image: "/success1.png",
        href: "/talents",
        title: "How Rural Scout helps talented athletes get noticed beyond their local communities"
    },
    {
        id: 2,
        tag: "Scouting",
        image: "/success2.png",
        href: "/talents",
        title: "How scouts discover promising players without geographical limitations"
    },
    {
        id: 3,
        tag: "Opportunity",
        image: "/success3.png",
        href: "/signin",
        title: "How Rural Scout is making sports opportunities accessible to every aspiring athlete"
    }
]

const Success = () => {
  return (
    <div className={`${jakarta.className} bg-[#f7f7f7] flex flex-col justify-center items-center py-20 px-6 sm:px-10 lg:px-24`}>
        <h1 className='text-3xl md:text-4xl lg:text-5xl font-bold text-center py-5 lg:py-10 max-w-4xl'>
            Trusted by those who discover and develop tomorrow&apos;s athletes.
        </h1>

        <Link
            href="/talents"
            className='flex items-center text-center bg-neutral-200 hover:bg-neutral-300 rounded-full px-5 py-2.5 duration-200 cursor-pointer font-medium text-sm'
        >
            Explore Stories <IoMdArrowDown className='inline ml-1.5' />
        </Link>

        <div className='w-full max-w-7xl grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-10 py-10 lg:py-14'>
            {success.map((item) => (
                <Link
                    key={item.id}
                    href={item.href}
                    className='group relative flex flex-col justify-end rounded-4xl bg-neutral-900 h-80 md:h-96 lg:h-[430px] overflow-hidden cursor-pointer border border-black/10'
                >
                    {item.image && (
                        <img
                            src={item.image}
                            alt={item.title}
                            className='absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105'
                        />
                    )}

                    <div className='absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10 transition-opacity duration-500 group-hover:from-black/95' />

                    <div className='relative z-10 p-7 flex flex-col justify-end'>
                        <span className='text-[11px] font-semibold uppercase tracking-widest text-neutral-300 mb-2'>
                            {item.tag}
                        </span>
                        <p className='text-white text-[18px] lg:text-[21px] font-semibold leading-snug transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2'>
                            {item.title}
                        </p>
                        <div className='mt-3 flex items-center gap-1.5 text-xs font-semibold text-white/80 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0'>
                            <span>Explore</span>
                            <IoMdArrowForward className='text-sm' />
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    </div>
  )
}

export default Success
