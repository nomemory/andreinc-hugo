+++
date = '2026-12-11'
draft = false
title = 'A cute "accidental pi"'
slug = 'a-cute-accidental-pi'
categories = ['math']
tags = ['analysis', 'integrals']
usekatex = true
customCSS = ['/css/2026-12-11-a-cute-accidental-pi/math.css']
+++

While randomly browsing a [Gemini capsule](https://en.wikipedia.org/wiki/Gemini_(protocol)), I found an *accidental $\pi$* in [this short article](https://portal.mozz.us/gemini/jsreed5.org/math/20260409-an-elegant-arctangent-formula/index.gmi).

$$
\arctan(1)+\arctan(2)+\arctan(3)=\pi
$$

After the initial amusement wears off and you think about it a little, you'll realize it's less of an *accidental $\pi$* than the Leibniz series or the *Basel Problem*, but it's still cool. I say it's *less* accidental because $\arctan$ is an inverse trigonometric function, which is clearly connected to the *circle*, and the *circle* is clearly connected to the number $\pi$. The amusement comes from the fact that $1,2,3$ are the first three positive integers. We use them, and we already have a nice $\pi$ to admire.

But if you think a little beyond $1$, $2$, and $3$, the same thing happens for any positive $a$, $b$, and $c$ with $a+b+c=abc$.

$$
\arctan(a)+\arctan(b)+\arctan(c) = \pi
$$

Why does this work? Write $A=\arctan(a)$, $B=\arctan(b)$, and $C=\arctan(c)$. Then $\sin A=a\cos A$, $\sin B=b\cos B$, and $\sin C=c\cos C$.

Using the addition formulas and factoring out the cosines gives

$$
\begin{aligned}
&\sin(A+B+C) \\
&=\sin(A+B)\cos C \\
&\quad+\cos(A+B)\sin C \\
&=\cos A\cos B\cos C\,(a+b+c-abc) \\
&=0.
\end{aligned}
$$

Since $a$, $b$, and $c$ are positive, each angle is in $(0,\pi/2)$, so their sum is in $(0,3\pi/2)$. The only zero of sine in that interval is $\pi$. That's why $A+B+C=\pi$.

---

Let's explore this problem a little more and play with the numbers.

Solving $a+b+c=abc$ for $c$ gives the following identity for $a,b>0$ with $ab>1$.

$$
\arctan(a)+\arctan(b)+\arctan\left(\frac{a+b}{ab-1}\right) = \pi
$$

Since $\pi$ accidentally appears for all these triplets, we can get creative with the values we pick for $a$ and $b$ and see if we can find nicer numbers.

So what if we pick $a=\frac{1}{x}$ and $b=x+1$ with $x>0$? Then $c=\frac{\frac{1}{x}+x+1}{\frac{x+1}{x}-1}=x^2+x+1$, and the triplet $(\frac{1}{x}, x+1, x^2+x+1)$ gives us an *accidental $\pi$*.

$$
\arctan\left(\frac{1}{x}\right) + \arctan\left(x+1\right) + \arctan\left(x^2+x+1\right) = \pi
$$

In a universe where an IQ of 200 is nothing to brag about, these nine triplets would probably make a good warm-up question.

$$
\begin{array}{ccc}
(1,2,3) & \left(\frac{1}{2},3,7\right) & \left(\frac{1}{3},4,13\right) \\[0.25em]
\left(\frac{1}{4},5,21\right) & \left(\frac{1}{5},6,31\right) & \left(\frac{1}{6},7,43\right) \\[0.25em]
\left(\frac{1}{7},8,57\right) & \left(\frac{1}{8},9,73\right) & \left(\frac{1}{9},10,91\right)
\end{array}
$$

*What do these triplets have in common?*

For $x=1,2,\ldots,9$, we get

<div class="pi-examples">

$$
\begin{aligned}
\arctan(1) + \arctan(2) + \arctan(3) &= \pi \\
\arctan\left(\frac{1}{2}\right) + \arctan(3) + \arctan(7) &= \pi \\
\arctan\left(\frac{1}{3}\right) + \arctan(4) + \arctan(13) &= \pi \\
\arctan\left(\frac{1}{4}\right) + \arctan(5) + \arctan(21) &= \pi \\
\arctan\left(\frac{1}{5}\right) + \arctan(6) + \arctan(31) &= \pi \\
\arctan\left(\frac{1}{6}\right) + \arctan(7) + \arctan(43) &= \pi \\
\arctan\left(\frac{1}{7}\right) + \arctan(8) + \arctan(57) &= \pi \\
\arctan\left(\frac{1}{8}\right) + \arctan(9) + \arctan(73) &= \pi \\
\arctan\left(\frac{1}{9}\right) + \arctan(10) + \arctan(91) &= \pi
\end{aligned}
$$

</div>

---

What if we make $b$ the arithmetic mean of $a$ and $c$? Then $a+c=2b$, so $a+b+c=abc$ becomes $3b=abc$. Since $b>0$, we can divide by $b$ and get $ac=3$.

So pick any two positive numbers whose product is $3$, throw in their arithmetic mean, and $\pi$ shows up again. With $a=x$ and $c=\frac{3}{x}$, we get

$$
(a,b,c)=\left(x,\,\frac{x+\frac{3}{x}}{2},\,\frac{3}{x}\right),\qquad x>0.
$$

For $x=1$, we're back to $(1,2,3)$.

---

But you know what? I don't necessarily like this condition $a+b+c=abc$. Can we start with any three positive numbers and somehow make $\pi$ appear again?

Let's take three positive numbers $x,y,z$ and scale them by the same factor $k>0$. If $a=kx$, $b=ky$, and $c=kz$, the condition we want to get rid of becomes

$$
k\left(x+y+z\right)=k^3 xyz \implies k = \sqrt{\frac{x+y+z}{xyz}}
$$

Substituting this value of $k$ into the arctangent sum gives

$$
\begin{aligned}
\pi &= \arctan(kx)+\arctan(ky) \\
    &\quad + \arctan(kz) \\
    &= \sum_{\text{cyc}} \arctan\left(\sqrt{\frac{x(x+y+z)}{yz}}\right).
\end{aligned}
$$

Or, if we write $S=x+y+z$ and $P=xyz$, then for any $x,y,z>0$ we have

$$
\arctan\left(x\cdot\sqrt{\frac{S}{P}}\right)+\arctan\left(y\cdot\sqrt{\frac{S}{P}}\right)+\arctan\left(z\cdot\sqrt{\frac{S}{P}}\right) = \pi
$$

---

But will this "trick" work for four positive numbers $x,y,z,t$? Can we find a $k>0$ such that

$$
\arctan(kx)+\arctan(ky)+\arctan(kz)+\arctan(kt)=\pi
$$

We can use a few trig ~~tricks~~ formulas.

$$
\cot(\pi - a)=-\cot(a)
$$

$$
\cot(a+b)=\frac{1-\tan a \tan b}{\tan a + \tan b}
$$

Move the last two arctangents to the right-hand side.

$$
\arctan(kx)+\arctan(ky)=\pi - \left[\arctan(kz)+\arctan(kt)\right]
$$

Both sides are in $(0,\pi)$, where cotangent is one-to-one. Taking cotangents on both sides, applying the two formulas, and cancelling a common factor of $1/k$ gives

$$
\frac{1-k^2 xy}{x+y}=\frac{k^2 zt-1}{z+t}
$$

Cross-multiplying and collecting the $k^2$ terms gives

$$
\begin{aligned}
k^2&=\frac{x+y+z+t}{xy(z+t)+zt(x+y)},\\
k&=\sqrt{\frac{x+y+z+t}{xyz+xyt+xzt+yzt}}.
\end{aligned}
$$

So to *accidentally* obtain $\pi$ from four positive numbers, we just need to scale them by this factor and add their arctangents.

$$
\sum_{\text{cyc}} \arctan(kx)=\pi
$$

---

And you know what's beautiful? For any $n\ge 3$ positive numbers, there's still a unique positive scale factor that makes the arctangents add up to $\pi$. Beautiful.

To see why, take $x_1,\ldots,x_n>0$ and write

$$
F(k)=\sum_{j=1}^{n}\arctan(kx_j),\qquad k\ge 0.
$$

Each term is continuous and strictly increasing in $k$, and each tends to $\frac{\pi}{2}$ as $k$ grows. So $F$ is continuous and strictly increasing, with $F(0)=0$ and $\lim_{k\to\infty}F(k)=\frac{n\pi}{2}$.

For $n\ge 3$, that limit is greater than $\pi$, so there's some finite $K>0$ with $F(K)>\pi$. By the intermediate value theorem, $F(k)=\pi$ for some $k$ between $0$ and $K$. Since $F$ is strictly increasing, it can hit $\pi$ only once.

I can now end this short writing by letting the reader know that finding that $k$ (that we know to exist) for $n \geq 3$ positive numbers is an exercise left to ... the reader. 


