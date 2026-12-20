// Contact form: send to Netlify Forms, then show the thank-you page.
// (It used to post to contact.php, which Netlify never runs, so messages could be lost.)
$(document).ready(function () {
	$('form#contact-form').on('submit', function (e) {
		e.preventDefault();
		var $form = $(this);
		var $btn = $form.find('[type="submit"]');
		$form.find('.form-error').remove();
		$btn.prop('disabled', true);
		$.ajax({
			url: '/',
			type: 'POST',
			contentType: 'application/x-www-form-urlencoded',
			data: $form.serialize()
		}).done(function () {
			window.location.href = 'thank-you.html';
		}).fail(function () {
			$btn.prop('disabled', false);
			$btn.parent().append('<p class="form-error" role="alert" style="color:#ffb4a8;margin-top:14px">Sorry, the message could not be sent. Please try again, or write to mhumzasofficial@gmail.com.</p>');
		});
	});
});
