+++
date = '2024-04-24'
draft = false
title = 'The Sinusoidal Tetris'
aliases = ['/blog/2024-04-24-the-sinusoidal-tetris/']
categories = ['math', 'programming']
tags = ['fourier', 'game-design']
usekatex = true
+++

<div class="tetris-log">
<h2 style="text-transform: uppercase; border-bottom: 2px solid #111; padding-bottom: 10px; margin-top: 0;">System Log: Sinusoidal Tetris</h2>
<p>Let's play Tetris, but with a twist. No geometrical figures will <i>fall from the sky</i>. Instead, you control a <a href="https://en.wikipedia.org/wiki/Sine_wave" style="color: #000; text-decoration: underline;">sinusoid</a>, defined by:</p>
<p style="text-align: center; font-size: 1.2rem; padding: 10px 0;">
\[ f(x) = A \cdot \sin(\omega x + \varphi) \]
</p>
<hr style="border: 0; border-top: 1px dashed #111; margin: 20px 0;">

{{< sinusoidal_tetris >}}

<hr style="border: 0; border-top: 1px dashed #111; margin: 20px 0;">
<h3 style="text-transform: uppercase; font-size: 1rem;">Control Map</h3>
<ul style="list-style-type: none; padding-left: 0; font-size: 0.9rem;">
<li><span style="font-weight: bold;">[S]</span> Increase angular frequency (\(\omega\))</li>
<li><span style="font-weight: bold;">[X]</span> Decrease angular frequency (\(\omega\))</li>
<li><span style="font-weight: bold;">[A]</span> Increase amplitude (\(A\))</li>
<li><span style="font-weight: bold;">[Z]</span> Decrease amplitude (\(A\))</li>
<li><span style="font-weight: bold;">[Q]</span> Increase phase (\(\varphi\))</li>
<li><span style="font-weight: bold;">[W]</span> Decrease phase (\(\varphi\))</li>
<li><span style="font-weight: bold;">[P]</span> Drop the sinusoid</li>
</ul>
<hr style="border: 0; border-top: 1px dashed #111; margin: 20px 0;">
<p>To win the game, you need to reduce the signal as close to zero as possible. It is hard but not impossible. There is a current threshold of <code>unit * 0.3</code>. Surviving is not winning. The <i>Path of the Alternating Phases</i> is boredom.</p>
<p style="background: #111; color: #FFF; padding: 10px; font-size: 0.85rem;">
PRO_TIP: A professional player turns off the suggestions. If you are a savant, you can compute the <a href="https://en.wikipedia.org/wiki/Fourier_series" style="color: #EEE;">Fourier Series Coefficients</a> in your head. Cancel that noise!
</p>
<div style="font-size: 0.8rem; margin-top: 40px; border-top: 1px solid #111; padding-top: 10px; opacity: 0.8;">
<p>Built with <a href="https://p5js.org/" style="color: #000;">p5js</a>. Source code: <a href="https://github.com/nomemory/andreinc-hugo/blob/main/static/js/2024-02-06-the-sinusoidal-tetris/tetris.js" style="color: #000;">[REPOSITORY]</a>.</p>
</div>
<p style="font-size: 0.7rem; text-align: right; margin-top: 20px; opacity: 0.5;">
<sup>* This game is a joke I put together during a weekend.</sup>
</p>
</div>
